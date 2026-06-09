import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { requireAuth, signToken } from "../src/auth.js";

function runMiddleware(authorization) {
  const req = { headers: { authorization } };
  const response = { statusCode: 200, body: null };
  const res = {
    status(code) {
      response.statusCode = code;
      return this;
    },
    json(body) {
      response.body = body;
      return this;
    },
  };
  let nextCalled = false;
  requireAuth(req, res, () => { nextCalled = true; });
  return { req, response, nextCalled };
}

test("firma y acepta un JWT Bearer válido", () => {
  const token = signToken({ id: "user-1", name: "Demo", role: "participant" });
  const result = runMiddleware(`Bearer ${token}`);

  assert.equal(result.nextCalled, true);
  assert.equal(result.req.user.sub, "user-1");
  assert.equal(result.req.user.role, "participant");
  assert.equal(result.req.user.iss, "golazo-api");
  assert.equal(result.req.user.aud, "golazo-web");
});

test("rechaza solicitudes sin JWT", () => {
  const result = runMiddleware(undefined);
  assert.equal(result.response.statusCode, 401);
  assert.equal(result.nextCalled, false);
});

test("rechaza JWT firmado con otro secreto", () => {
  const token = jwt.sign({ sub: "user-1" }, "otro-secreto", {
    algorithm: "HS256",
    issuer: "golazo-api",
    audience: "golazo-web",
  });
  const result = runMiddleware(`Bearer ${token}`);
  assert.equal(result.response.statusCode, 401);
  assert.equal(result.nextCalled, false);
});
