import "dotenv/config";
import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { query, transaction } from "./db.js";
import { requireAdmin, requireAuth, signToken } from "./auth.js";
import { recalculateScores } from "./recalculate.js";

export const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "64kb" }));

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

app.get("/api/health", asyncRoute(async (_req, res) => {
  await query("SELECT 1");
  res.json({ status: "ok", instance: process.env.HOSTNAME || "local" });
}));

app.use(rateLimit({ windowMs: 60_000, limit: 300 }));

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) {
    return res.status(400).json({ error: "Nombre, correo y contraseña de 6+ caracteres son requeridos" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const { rows } = await query(
      "INSERT INTO users(name, email, password_hash) VALUES($1, lower($2), $3) RETURNING id, name, email, role",
      [name, email, passwordHash],
    );
    res.status(201).json({ user: rows[0], token: signToken(rows[0]) });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "El correo ya está registrado" });
    throw error;
  }
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const { rows } = await query("SELECT * FROM users WHERE email = lower($1)", [req.body.email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(req.body.password || "", user.password_hash))) {
    return res.status(401).json({ error: "Credenciales incorrectas" });
  }
  res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    token: signToken(user),
  });
}));

app.get("/api/auth/me", requireAuth, asyncRoute(async (req, res) => {
  const { rows } = await query(
    "SELECT id, name, email, role FROM users WHERE id=$1",
    [req.user.sub],
  );
  if (!rows[0]) return res.status(401).json({ error: "Usuario no encontrado" });
  res.json({ user: rows[0] });
}));

app.get("/api/matches", requireAuth, asyncRoute(async (_req, res) => {
  const { rows } = await query(
    `SELECT m.*, ht.name home_team, ht.code home_code, at.name away_team, at.code away_code
     FROM matches m JOIN teams ht ON ht.id=m.home_team_id JOIN teams at ON at.id=m.away_team_id
     ORDER BY m.starts_at`,
  );
  res.json(rows);
}));

app.get("/api/predictions/me", requireAuth, asyncRoute(async (req, res) => {
  const { rows } = await query("SELECT * FROM predictions WHERE user_id=$1", [req.user.sub]);
  res.json(rows);
}));

app.put("/api/predictions/:matchId", requireAuth, asyncRoute(async (req, res) => {
  const home = Number(req.body.home_score);
  const away = Number(req.body.away_score);
  if (!Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0 || home > 30 || away > 30) {
    return res.status(400).json({ error: "Marcadores inválidos" });
  }
  const { rows: matches } = await query("SELECT * FROM matches WHERE id=$1", [req.params.matchId]);
  if (!matches[0]) return res.status(404).json({ error: "Partido no encontrado" });
  if (new Date(matches[0].starts_at) <= new Date()) {
    return res.status(409).json({ error: "El partido ya inició; la predicción está cerrada" });
  }
  const { rows } = await query(
    `INSERT INTO predictions(user_id, match_id, home_score, away_score)
     VALUES($1,$2,$3,$4)
     ON CONFLICT(user_id, match_id) DO UPDATE
     SET home_score=$3, away_score=$4, submitted_at=now()
     RETURNING *`,
    [req.user.sub, req.params.matchId, home, away],
  );
  res.json(rows[0]);
}));

app.get("/api/leaderboard", requireAuth, asyncRoute(async (req, res) => {
  const roomId = req.query.room;
  if (roomId) {
    const { rows: memberships } = await query(
      "SELECT 1 FROM room_members WHERE room_id=$1 AND user_id=$2",
      [roomId, req.user.sub],
    );
    if (!memberships[0]) return res.status(403).json({ error: "No perteneces a esta sala" });
  }
  const params = roomId ? [roomId] : [];
  const roomJoin = roomId ? "JOIN room_members rm ON rm.user_id=u.id AND rm.room_id=$1" : "";
  const { rows } = await query(
    `SELECT u.id, u.name, COALESCE(SUM(p.points),0)::int points,
            COUNT(p.id) FILTER (WHERE p.points > 0)::int hits
     FROM users u ${roomJoin}
     LEFT JOIN predictions p ON p.user_id=u.id
     GROUP BY u.id, u.name ORDER BY points DESC, hits DESC, u.name`,
    params,
  );
  res.json(rows);
}));

app.get("/api/rooms", requireAuth, asyncRoute(async (req, res) => {
  const { rows } = await query(
    `SELECT r.*, u.name owner_name, COUNT(rm.user_id)::int member_count
     FROM rooms r JOIN users u ON u.id=r.owner_id JOIN room_members rm ON rm.room_id=r.id
     WHERE EXISTS(SELECT 1 FROM room_members mine WHERE mine.room_id=r.id AND mine.user_id=$1)
     GROUP BY r.id,u.name ORDER BY r.created_at DESC`,
    [req.user.sub],
  );
  res.json(rows);
}));

app.post("/api/rooms", requireAuth, asyncRoute(async (req, res) => {
  if (!req.body.name?.trim()) return res.status(400).json({ error: "Nombre requerido" });
  const room = await transaction(async (client) => {
    const { rows } = await client.query(
      "INSERT INTO rooms(name, owner_id) VALUES($1,$2) RETURNING *",
      [req.body.name.trim(), req.user.sub],
    );
    await client.query("INSERT INTO room_members(room_id,user_id) VALUES($1,$2)", [rows[0].id, req.user.sub]);
    return rows[0];
  });
  res.status(201).json(room);
}));

app.post("/api/rooms/join", requireAuth, asyncRoute(async (req, res) => {
  const { rows } = await query("SELECT id,name FROM rooms WHERE invite_code=upper($1)", [req.body.code || ""]);
  if (!rows[0]) return res.status(404).json({ error: "Código de invitación inválido" });
  await query("INSERT INTO room_members(room_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING", [rows[0].id, req.user.sub]);
  res.json(rows[0]);
}));

app.put("/api/admin/matches/:id/result", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const home = Number(req.body.home_score);
  const away = Number(req.body.away_score);
  if (!Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0) {
    return res.status(400).json({ error: "Marcadores inválidos" });
  }
  const match = await transaction(async (client) => {
    const { rows } = await client.query(
      "UPDATE matches SET home_score=$1, away_score=$2, status='finished' WHERE id=$3 RETURNING *",
      [home, away, req.params.id],
    );
    if (!rows[0]) return null;
    await recalculateScores(client);
    return rows[0];
  });
  if (!match) return res.status(404).json({ error: "Partido no encontrado" });
  res.json(match);
}));

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Error interno del servidor" });
});
