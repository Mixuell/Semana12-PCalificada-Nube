import { useEffect, useState } from "react";
import { api } from "./api.js";

function Auth({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post(register ? "/auth/register" : "/auth/login", form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo ingresar");
    }
  }

  return <main className="auth-page">
    <div className="stadium-lights"><span /><span /><span /></div>
    <section className="auth-copy">
      <span className="live-chip"><i className="bi bi-broadcast-pin" /> EN VIVO · MUNDIAL 2026</span>
      <h1>Predice. Compite. Sube al podio.</h1>
      <p>Un tablero estilo sportsbook para armar marcadores, retar a tus salas y ganar puntos por precision.</p>
      <div className="rule-pills">
        <span>Exacto +5</span><span>Ganador +3</span><span>Diferencia +2</span><span>Racha +2</span><span>Anticipada +1</span>
      </div>
      <div className="auth-market">
        <div><i className="bi bi-calendar2-week" /><small>Mercado abierto</small><b>6 partidos</b></div>
        <div><i className="bi bi-people-fill" /><small>Salas privadas</small><b>Invitacion</b></div>
        <div><i className="bi bi-graph-up-arrow" /><small>Ranking</small><b>En vivo</b></div>
      </div>
      <div className="hero-ticket">
        <span>Ticket caliente</span>
        <b>ARG 2 - 1 FRA</b>
        <small>Marcador exacto: 5 pts + bonus anticipado</small>
      </div>
    </section>
    <form className="auth-card" onSubmit={submit}>
      <div className="brand"><i className="bi bi-trophy-fill" /> GOLAZO SPORTS</div>
      <h2>{register ? "Crear cuenta" : "Acceso de jugador"}</h2>
      <p className="form-note">Ingresa para gestionar predicciones, salas y resultados.</p>
      {register && <input className="form-control" placeholder="Nombre" value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })} />}
      <input className="form-control" type="email" placeholder="Correo" value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <input className="form-control" type="password" placeholder="Contrasena" value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })} />
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <button className="btn btn-lime w-100">{register ? "Registrarme" : "Ingresar"}</button>
      <button type="button" className="btn btn-link" onClick={() => setRegister(!register)}>
        {register ? "Ya tengo una cuenta" : "Crear una cuenta nueva"}
      </button>
    </form>
  </main>;
}

function MatchCard({ match, prediction, save }) {
  const [home, setHome] = useState(prediction?.home_score ?? "");
  const [away, setAway] = useState(prediction?.away_score ?? "");
  const startsAt = new Date(match.starts_at);
  const closed = startsAt <= new Date();
  const earlyWindow = startsAt.getTime() - Date.now() > 24 * 60 * 60 * 1000;
  const predicted = home !== "" && away !== "";
  const statusLabel = match.status === "finished" ? "Finalizado" : closed ? "Cerrado" : "Abierto";

  return <article className="match-card">
    <div className="match-meta">
      <span>{match.stage} · {statusLabel}</span>
      <span>{startsAt.toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" })}</span>
    </div>
    <div className="market-line">
      <span><small>Local</small><b>{match.home_code}</b></span>
      <span><small>Empate</small><b>X</b></span>
      <span><small>Visita</small><b>{match.away_code}</b></span>
      <em>{earlyWindow ? "Bonus activo" : "Cierre cercano"}</em>
    </div>
    <div className="teams">
      <div><b className="flag">{match.home_code}</b><strong>{match.home_team}</strong></div>
      <input aria-label={`Goles de ${match.home_team}`} type="number" min="0" max="30" value={home}
        disabled={closed} onChange={(e) => setHome(e.target.value)} />
      <span className="versus">VS</span>
      <input aria-label={`Goles de ${match.away_team}`} type="number" min="0" max="30" value={away}
        disabled={closed} onChange={(e) => setAway(e.target.value)} />
      <div><b className="flag">{match.away_code}</b><strong>{match.away_team}</strong></div>
    </div>
    {match.status === "finished"
      ? <div className="result">
          <span>Final: {match.home_score} - {match.away_score} · Ganaste {prediction?.points || 0} pts</span>
          {prediction && <small>
            Base {prediction.base_points} · Anticipada {prediction.early_points} · Racha {prediction.streak_points}
          </small>}
        </div>
      : <div className="match-actions">
          <span className={earlyWindow ? "status-ok" : "status-warn"}>
            {predicted ? `Boleto: ${home}-${away}` : "Define tu marcador"}
            {" · "}
            {earlyWindow ? "+1 anticipacion" : "solo base"}
          </span>
          <button className="btn btn-outline-light btn-sm" disabled={closed || home === "" || away === ""}
            onClick={() => save(match.id, home, away)}>Guardar prediccion</button>
        </div>}
  </article>;
}

function Leaderboard({ rows, rooms, selectedRoom, setSelectedRoom }) {
  const title = selectedRoom
    ? rooms.find((room) => room.id === selectedRoom)?.name || "Sala"
    : "Tabla general";

  return <section className="panel leaderboard-panel">
    <div className="panel-title"><h3>{title}</h3><i className="bi bi-bar-chart-fill" /></div>
    <select className="form-select board-filter" value={selectedRoom} onChange={(e) => setSelectedRoom(e.target.value)}>
      <option value="">Ranking general</option>
      {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
    </select>
    <div className="leader-list">
      {rows.map((row, index) => <div className="leader" key={row.id}>
        <span className={`position p${index + 1}`}>{index + 1}</span>
        <span className="avatar">{row.name.slice(0, 1).toUpperCase()}</span>
        <span className="leader-name">{row.name}<small>{row.hits} aciertos</small></span>
        <b className="leader-points">{row.points} pts</b>
      </div>)}
    </div>
  </section>;
}

function Rooms({ rooms, reload, setSelectedRoom }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");

  async function create() {
    try {
      await api.post("/rooms", { name });
      setName("");
      setMessage("Sala creada");
      reload();
    } catch (err) {
      setMessage(err.response?.data?.error || "No se pudo crear la sala");
    }
  }

  async function join() {
    try {
      await api.post("/rooms/join", { code });
      setCode("");
      setMessage("Te uniste a la sala");
      reload();
    } catch (err) {
      setMessage(err.response?.data?.error || "No se pudo unir");
    }
  }

  return <section className="panel">
    <div className="panel-title"><h3>Mis salas</h3><i className="bi bi-people-fill" /></div>
    {rooms.map((room) => <button className="room" key={room.id} onClick={() => setSelectedRoom(room.id)}>
      <span><b>{room.name}</b><small>{room.member_count} participantes · codigo {room.invite_code}</small></span>
      <i className="bi bi-chevron-right" />
    </button>)}
    <div className="room-actions">
      <input className="form-control" placeholder="Nombre de nueva sala" value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn btn-lime" disabled={!name.trim()} onClick={create}>Crear</button>
      <input className="form-control" placeholder="Codigo de invitacion" value={code} onChange={(e) => setCode(e.target.value)} />
      <button className="btn btn-outline-light" disabled={!code.trim()} onClick={join}>Unirme</button>
      {message && <small>{message}</small>}
    </div>
  </section>;
}

function RulesPanel() {
  const rules = [
    ["Exacto", "5 pts", "Marcador identico al resultado final."],
    ["Ganador", "3 pts", "Gana, pierde o empata como predijiste."],
    ["Diferencia", "+2 pts", "Mismo margen de goles sin marcador exacto."],
    ["Racha", "+2 pts", "Cada 3 aciertos consecutivos de ganador."],
    ["Anticipada", "+1 pt", "Prediccion hecha mas de 24 horas antes."],
  ];

  return <section className="panel rules-panel">
    <div className="panel-title"><h3>Reglas de puntaje</h3><i className="bi bi-list-check" /></div>
    <div className="rules-grid">
      {rules.map(([name, points, detail]) => <div className="rule-row" key={name}>
        <b>{name}</b><strong>{points}</strong><small>{detail}</small>
      </div>)}
    </div>
  </section>;
}

function InsightsPanel({ matches, predictions, leaders, user }) {
  const finished = matches.filter((match) => match.status === "finished").length;
  const saved = predictions.length;
  const early = predictions.filter((prediction) => prediction.early_points > 0).length;
  const position = leaders.findIndex((row) => row.id === user.id) + 1;
  const leader = leaders[0];
  const pending = matches.length - finished;

  return <section className="panel insight-panel">
    <div className="panel-title"><h3>Estadisticas inteligentes</h3><i className="bi bi-stars" /></div>
    <div className="stats-grid">
      <div><small>Predicciones</small><b>{saved}</b></div>
      <div><small>Anticipadas</small><b>{early}</b></div>
      <div><small>Por jugar</small><b>{pending}</b></div>
      <div><small>Tu posicion</small><b>{position || "-"}</b></div>
    </div>
    <p className="insight">
      {leader
        ? `${leader.name} lidera con ${leader.points} pts. Prioriza predicciones anticipadas para sumar bonus antes del cierre.`
        : "Aun no hay puntajes calculados. Registra predicciones antes de que inicien los partidos."}
    </p>
  </section>;
}

function AdminPanel({ matches, reload }) {
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState("");

  function setScore(matchId, field, value) {
    setDrafts({ ...drafts, [matchId]: { ...drafts[matchId], [field]: value } });
  }

  async function saveResult(match) {
    const draft = drafts[match.id] || {};
    const home_score = draft.home_score ?? match.home_score ?? "";
    const away_score = draft.away_score ?? match.away_score ?? "";
    if (home_score === "" || away_score === "") return setMessage("Completa ambos marcadores");
    await api.put(`/admin/matches/${match.id}/result`, { home_score, away_score });
    setMessage("Resultado guardado y puntajes recalculados");
    setTimeout(() => setMessage(""), 2500);
    reload();
  }

  return <section className="panel admin-panel">
    <div className="panel-title"><h3>Administrar resultados</h3><i className="bi bi-shield-check" /></div>
    {matches.map((match) => {
      const draft = drafts[match.id] || {};
      return <div className="admin-match" key={match.id}>
        <span><b>{match.home_code} vs {match.away_code}</b><small>{match.stage} · {match.status}</small></span>
        <input type="number" min="0" value={draft.home_score ?? match.home_score ?? ""}
          onChange={(e) => setScore(match.id, "home_score", e.target.value)} />
        <input type="number" min="0" value={draft.away_score ?? match.away_score ?? ""}
          onChange={(e) => setScore(match.id, "away_score", e.target.value)} />
        <button className="btn btn-lime btn-sm" onClick={() => saveResult(match)}>Guardar</button>
      </div>;
    })}
    {message && <small className="panel-message">{message}</small>}
  </section>;
}

function Dashboard({ user, logout }) {
  const [matches, setMatches] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState("");
  const [toast, setToast] = useState("");

  async function load() {
    const [m, p, r] = await Promise.all([api.get("/matches"), api.get("/predictions/me"), api.get("/rooms")]);
    setMatches(m.data);
    setPredictions(p.data);
    setRooms(r.data);
  }

  async function loadLeaders() {
    setLeaders((await api.get("/leaderboard", { params: selectedRoom ? { room: selectedRoom } : {} })).data);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => { loadLeaders(); }, [selectedRoom]);

  async function save(matchId, home_score, away_score) {
    await api.put(`/predictions/${matchId}`, { home_score, away_score });
    setToast("Prediccion guardada");
    setTimeout(() => setToast(""), 2200);
    load();
  }

  const total = leaders.find((x) => x.id === user.id)?.points || 0;
  const openMatches = matches.filter((match) => match.status !== "finished").length;
  const savedPredictions = predictions.length;
  const nextMatch = matches.find((match) => match.status !== "finished");

  return <>
    <nav>
      <div className="brand"><i className="bi bi-trophy-fill" /> GOLAZO SPORTS</div>
      <div className="nav-tabs"><span>Mercados</span><span>Salas</span><span>Ranking</span></div>
      <span className="nav-user">Hola, {user.name} <button onClick={logout}><i className="bi bi-box-arrow-right" /></button></span>
    </nav>
    <header className="hero">
      <div><span className="live-chip"><i className="bi bi-lightning-charge-fill" /> MERCADOS ABIERTOS</span><h1>Tu tablero del Mundial.</h1>
        <p>Analiza cada encuentro, registra tu marcador y compite por puntos en tus grupos.</p>
        {nextMatch && <div className="next-strip">
          <span>Proximo partido</span><b>{nextMatch.home_code} vs {nextMatch.away_code}</b><small>{nextMatch.stage}</small>
        </div>}
      </div>
      <div className="hero-board">
        <div className="score-box"><small>TUS PUNTOS</small><strong>{total}</strong><span>Ranking en vivo</span></div>
        <div><small>Partidos abiertos</small><b>{openMatches}</b></div>
        <div><small>Boletos guardados</small><b>{savedPredictions}</b></div>
      </div>
    </header>
    <main className="dashboard">
      <section className="matches">
        <div className="section-heading"><div><span className="eyebrow">PROXIMOS ENCUENTROS</span><h2>Partidos</h2></div>
          <span className="bonus"><i className="bi bi-lightning-fill" /> +1 punto si predices 24h antes</span></div>
        <div className="promo-band">
          <div><span>Racha activa</span><b>3 aciertos = +2 pts</b></div>
          <div><span>Juega temprano</span><b>Bonus +1</b></div>
          <div><span>Salas privadas</span><b>Codigo invitacion</b></div>
        </div>
        {matches.map((match) => <MatchCard key={match.id} match={match}
          prediction={predictions.find((p) => p.match_id === match.id)} save={save} />)}
      </section>
      <aside>
        <Leaderboard rows={leaders} rooms={rooms} selectedRoom={selectedRoom} setSelectedRoom={setSelectedRoom} />
        <Rooms rooms={rooms} reload={load} setSelectedRoom={setSelectedRoom} />
        <RulesPanel />
        <InsightsPanel matches={matches} predictions={predictions} leaders={leaders} user={user} />
        {user.role === "admin" && <AdminPanel matches={matches} reload={() => { load(); loadLeaders(); }} />}
      </aside>
    </main>
    {toast && <div className="toast-note"><i className="bi bi-check-circle-fill" /> {toast}</div>}
  </>;
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  function logout() { localStorage.clear(); setUser(null); }

  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener("auth:expired", expire);

    if (localStorage.getItem("token")) {
      api.get("/auth/me")
        .then(({ data }) => {
          localStorage.setItem("user", JSON.stringify(data.user));
          setUser(data.user);
        })
        .catch(() => setUser(null));
    }

    return () => window.removeEventListener("auth:expired", expire);
  }, []);

  return user ? <Dashboard user={user} logout={logout} /> : <Auth onLogin={setUser} />;
}
