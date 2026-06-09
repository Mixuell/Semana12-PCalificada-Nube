export function outcome(home, away) {
  return home === away ? 0 : home > away ? 1 : -1;
}

export function calculatePredictionScore(prediction, match) {
  const predictedOutcome = outcome(prediction.home_score, prediction.away_score);
  const actualOutcome = outcome(match.home_score, match.away_score);
  const exact =
    prediction.home_score === match.home_score &&
    prediction.away_score === match.away_score;
  const correctOutcome = predictedOutcome === actualOutcome;
  const correctDifference =
    correctOutcome &&
    prediction.home_score - prediction.away_score ===
      match.home_score - match.away_score;

  let basePoints = 0;
  if (exact) basePoints = 5;
  else {
    if (correctOutcome) basePoints += 3;
    if (correctDifference) basePoints += 2;
  }

  const submittedAt = new Date(prediction.submitted_at);
  const startsAt = new Date(match.starts_at);
  const early = startsAt.getTime() - submittedAt.getTime() > 24 * 60 * 60 * 1000;

  return {
    basePoints,
    earlyPoints: early ? 1 : 0,
    correctOutcome,
    total: basePoints + (early ? 1 : 0),
  };
}

export function applyStreakBonuses(scoredPredictions) {
  let streak = 0;
  return scoredPredictions.map((item) => {
    streak = item.correctOutcome ? streak + 1 : 0;
    const streakPoints = item.correctOutcome && streak % 3 === 0 ? 2 : 0;
    return { ...item, streakPoints, total: item.total + streakPoints };
  });
}
