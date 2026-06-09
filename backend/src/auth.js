import jwt from "jsonwebtoken";

const secret = () => process.env.JWT_SECRET || "dev-secret";
const jwtIdentity = {
  issuer: "golazo-api",
  audience: "golazo-web",
};
const signOptions = {
  ...jwtIdentity,
  algorithm: "HS256",
};
const verifyOptions = {
  ...jwtIdentity,
  algorithms: ["HS256"],
};

export function signToken(user) {
  return jwt.sign({ name: user.name, role: user.role }, secret(), {
    ...signOptions,
    subject: user.id,
    expiresIn: "12h",
  });
}

export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;
  if (!token) return res.status(401).json({ error: "Autenticación requerida" });
  try {
    req.user = jwt.verify(token, secret(), verifyOptions);
    next();
  } catch {
    res.status(401).json({ error: "Token inválido o vencido" });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Permiso de administrador requerido" });
  }
  next();
}
