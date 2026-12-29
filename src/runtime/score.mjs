export const normalLevels = 10;
export const islandCount = 3;
export const normalTotal = normalLevels * islandCount;
export const maxLevelScore = 100;
export const maxScore = normalTotal * maxLevelScore;
export const starsPerLevel = 3;
export const maxStars = normalTotal * starsPerLevel;
export const captainStars = Math.round(maxStars * .9);
export const navigatorStars = Math.round(maxStars * .75);
export const retryPenalty = 10;
export const maxRetries = maxLevelScore / retryPenalty;
export const maxLevelTime = 24 * 60 * 60 * 1000;

export function validLevelTime(ms) {
  return Number.isInteger(ms) && ms >= 0 && ms <= maxLevelTime;
}

export function validAttempt(attempt) {
  return attempt && validLevelTime(attempt.ms) && Number.isInteger(attempt.retries)
    && attempt.retries >= 0 && attempt.retries <= maxRetries;
}

export function starsFromScore(score) {
  return Math.round(score * starsPerLevel / maxLevelScore);
}

export function summarize(attempts, challengeTimes = []) {
  let score = 0;
  let elapsedMs = challengeTimes.reduce((total,time) => total + time,0);
  for (const attempt of attempts) {
    score += maxLevelScore - attempt.retries * retryPenalty;
    elapsedMs += attempt.ms;
  }
  const stars = starsFromScore(score);
  const tier = stars >= captainStars && elapsedMs <= 15 * 60 * 1000 ? 'Captain'
    : stars >= navigatorStars && elapsedMs <= 30 * 60 * 1000 ? 'Navigator'
      : 'Explorer';
  return {score, stars, elapsedMs, tier};
}
