import { calculatePredictionScore, applyStreakBonuses } from "./scoring.js";

export async function recalculateScores(client) {
  const { rows: users } = await client.query("SELECT id FROM users");

  for (const user of users) {
    const { rows } = await client.query(
      `SELECT p.id, p.home_score, p.away_score, p.submitted_at,
              m.home_score actual_home_score, m.away_score actual_away_score,
              m.starts_at
       FROM predictions p
       JOIN matches m ON m.id = p.match_id
       WHERE p.user_id = $1 AND m.status = 'finished'
       ORDER BY m.starts_at`,
      [user.id],
    );

    const scored = applyStreakBonuses(
      rows.map((row) => {
        const score = calculatePredictionScore(row, {
          home_score: row.actual_home_score,
          away_score: row.actual_away_score,
          starts_at: row.starts_at,
        });
        return { ...row, ...score };
      }),
    );

    for (const item of scored) {
      await client.query(
        `UPDATE predictions
         SET base_points = $1, early_points = $2, streak_points = $3, points = $4
         WHERE id = $5`,
        [item.basePoints, item.earlyPoints, item.streakPoints, item.total, item.id],
      );
    }
  }
}
