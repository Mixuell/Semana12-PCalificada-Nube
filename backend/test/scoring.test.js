import test from "node:test";
import assert from "node:assert/strict";
import { applyStreakBonuses, calculatePredictionScore } from "../src/scoring.js";

const match = {
  home_score: 2,
  away_score: 1,
  starts_at: "2026-06-12T20:00:00Z",
};

test("otorga 5 puntos por resultado exacto y bonus anticipado", () => {
  const score = calculatePredictionScore(
    { home_score: 2, away_score: 1, submitted_at: "2026-06-10T10:00:00Z" },
    match,
  );
  assert.deepEqual(score, { basePoints: 5, earlyPoints: 1, correctOutcome: true, total: 6 });
});

test("otorga 3 puntos por ganador correcto sin marcador exacto", () => {
  const score = calculatePredictionScore(
    { home_score: 4, away_score: 0, submitted_at: "2026-06-12T19:00:00Z" },
    match,
  );
  assert.equal(score.basePoints, 3);
  assert.equal(score.earlyPoints, 0);
});

test("acumula ganador y diferencia correcta cuando no es exacto", () => {
  const score = calculatePredictionScore(
    { home_score: 3, away_score: 2, submitted_at: "2026-06-12T19:00:00Z" },
    match,
  );
  assert.equal(score.basePoints, 5);
});

test("agrega 2 puntos cada tres resultados consecutivos acertados", () => {
  const result = applyStreakBonuses([
    { correctOutcome: true, total: 3 },
    { correctOutcome: true, total: 3 },
    { correctOutcome: true, total: 3 },
    { correctOutcome: false, total: 0 },
    { correctOutcome: true, total: 3 },
  ]);
  assert.deepEqual(result.map((x) => x.streakPoints), [0, 0, 2, 0, 0]);
});

test("no otorga bonus anticipado cuando faltan exactamente 24 horas", () => {
  const score = calculatePredictionScore(
    { home_score: 2, away_score: 1, submitted_at: "2026-06-11T20:00:00Z" },
    match,
  );
  assert.equal(score.earlyPoints, 0);
});

test("otorga bonus de racha tambien en el sexto acierto consecutivo", () => {
  const result = applyStreakBonuses(Array.from({ length: 6 }, () => ({ correctOutcome: true, total: 3 })));
  assert.deepEqual(result.map((x) => x.streakPoints), [0, 0, 2, 0, 0, 2]);
});
