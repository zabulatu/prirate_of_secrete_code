import { normalTotal, maxLevelScore, starsPerLevel, validLevelTime, validAttempt, summarize } from '../src/runtime/score.mjs';
import { currentCourseVersion, legacyCourseVersion, finalChallenge, createCourse, validFinalChallengeProgram,
  stages, stageKey, levelProblem, validLevels } from '../src/runtime/routes.mjs';

const resultId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const maxRequestBytes = 4096;

function json(value, status = 200) {
  return Response.json(value, {status, headers:{'Cache-Control':'no-store'}});
}

async function readJson(request, origin) {
  if (request.headers.get('Origin') !== origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return json({error:'Invalid request'}, 403);
  }
  if (Number(request.headers.get('Content-Length')) > maxRequestBytes) {
    return json({error:'Request is too large'}, 413);
  }
  try {
    const raw = await request.text();
    if (raw.length > maxRequestBytes) return json({error:'Request is too large'}, 413);
    return JSON.parse(raw);
  } catch {
    return json({error:'Invalid JSON'}, 400);
  }
}

function isId(value) {
  return typeof value === 'string' && resultId.test(value);
}

function teamName(value) {
  const name = typeof value === 'string' ? value.trim().normalize('NFC') : '';
  return name && name.length <= 40 && !/[\p{Cc}]/u.test(name) ? name : '';
}

function readRound(db, id) {
  return db.prepare(
    `SELECT id, host_token_hash AS hostTokenHash, started_at AS startedAt,
      varied_routes AS variedRoutes, include_challenge_time AS includeChallengeTime,
      course_version AS courseVersion, level_set_id AS levelSetId
      FROM competition_rounds WHERE id = ?`
  ).bind(id).first();
}

// Each save adds a new set, so rounds and saved games keep the levels they started with.
async function readLevelSet(db, id) {
  const row = Number.isSafeInteger(id) && id > 0
    ? await db.prepare('SELECT id, levels FROM level_sets WHERE id = ?').bind(id).first() : null;
  return row ? {id:row.id,levels:validLevels(JSON.parse(row.levels))} : {id:0,levels:{}};
}

async function currentLevelSet(db) {
  const latest = await db.prepare('SELECT MAX(id) AS id FROM level_sets').bind().first();
  return readLevelSet(db,latest?.id);
}

function roundStarted(round) {
  return Boolean(round.startedAt);
}

async function hashHostToken(token) {
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest),byte => byte.toString(16).padStart(2,'0')).join('');
}

async function saveResult(request, db, origin) {
  const body = await readJson(request, origin);
  if (body instanceof Response) return body;
  const {id, nickname: name, attempts, challengePrograms, challengeTimes, roundId = null} = body ?? {};
  const nickname = teamName(name);
  if (!isId(id) || !nickname || (roundId !== null && !isId(roundId))
    || !Array.isArray(attempts) || attempts.length !== normalTotal || !attempts.every(validAttempt)) {
    return json({error:'Invalid result'}, 400);
  }
  if (!db) return json({error:'Result storage is unavailable'}, 503);
  try {
    const round = roundId === null ? null : await readRound(db,roundId);
    if (roundId !== null && !round) return json({error:'Round not found'}, 404);
    if (round && !roundStarted(round)) return json({error:'Round has not started'}, 409);
    const version = round?.courseVersion ?? (body.courseVersion === currentCourseVersion ? currentCourseVersion : legacyCourseVersion);
    const {count} = finalChallenge(version);
    const {levels} = await readLevelSet(db,round ? round.levelSetId : body.levelSetId);
    const course = createCourse(round ? (round.variedRoutes === 1 ? round.id : null) : id,version,levels);
    if (!Array.isArray(challengePrograms) || challengePrograms.length !== count
      || !challengePrograms.every((program,level) => validFinalChallengeProgram(level,program,course,version)
        || (!round && validFinalChallengeProgram(level,program,undefined,version)))) {
      return json({error:'Complete the final challenge before saving the result'}, 400);
    }
    const includeChallengeTime = round ? round.includeChallengeTime === 1 : challengeTimes !== undefined;
    if (includeChallengeTime && (!Array.isArray(challengeTimes) || challengeTimes.length !== count
      || !challengeTimes.every(validLevelTime))) {
      return json({error:'Invalid final challenge times'}, 400);
    }
    const {score, elapsedMs, tier} = summarize(attempts,includeChallengeTime ? challengeTimes : []);
    if (round) {
      await db.prepare(
        'UPDATE competition_teams SET score = ?, elapsed_ms = ?, tier = ? WHERE round_id = ? AND id = ? AND nickname = ? AND score IS NULL'
      ).bind(score, elapsedMs, tier, roundId, id, nickname).run();
      const saved = await db.prepare(
        'SELECT score, elapsed_ms AS elapsedMs, tier FROM competition_teams WHERE round_id = ? AND id = ? AND nickname = ?'
      ).bind(roundId, id, nickname).first();
      return saved ? json(saved) : json({error:'Team is not registered in this round'}, 409);
    }
    await db.prepare(
      'INSERT INTO game_results (id, nickname, score, elapsed_ms, tier) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING'
    ).bind(id, nickname, score, elapsedMs, tier).run();
    const saved = await db.prepare(
      'SELECT score, elapsed_ms AS elapsedMs, tier FROM game_results WHERE id = ?'
    ).bind(id).first();
    return json(saved);
  } catch (error) {
    console.error('Unable to save a game result', error?.name ?? 'DatabaseError');
    return json({error:'Unable to save the result'}, 503);
  }
}

async function createRound(request, db, origin) {
  if (request.method !== 'POST') return json({error:'Method not allowed'}, 405);
  if (request.headers.get('Origin') !== origin) return json({error:'Invalid request'}, 403);
  const id = crypto.randomUUID();
  const hostToken = crypto.randomUUID();
  await db.prepare(`INSERT INTO competition_rounds (id, host_token_hash, varied_routes, include_challenge_time, course_version, level_set_id)
    VALUES (?, ?, 1, 1, ?, (SELECT MAX(id) FROM level_sets))`).bind(id,await hashHostToken(hostToken),currentCourseVersion).run();
  return json({id, hostToken}, 201);
}

async function isRoundHost(request, round) {
  const token = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  return isId(token) && round.hostTokenHash === await hashHostToken(token);
}

async function beginRound(request, db, origin, round) {
  if (request.headers.get('Origin') !== origin || !(await isRoundHost(request,round))) {
    return json({error:'Only the organizer can start this round'}, 403);
  }
  if (!roundStarted(round)) {
    await db.prepare(`
      UPDATE competition_rounds SET started_at = CURRENT_TIMESTAMP
      WHERE id = ? AND started_at IS NULL
        AND EXISTS (SELECT 1 FROM competition_teams WHERE round_id = ?)
    `).bind(round.id,round.id).run();
    if (!roundStarted(await readRound(db,round.id))) return json({error:'Waiting for teams'}, 409);
  }
  return json({started:true});
}

async function showStandings(db, round, request) {
  const started = roundStarted(round);
  const canJoin = round.hostTokenHash !== null;
  const {results} = await db.prepare(`
    WITH teams AS (
      SELECT nickname, score, elapsed_ms,
             CAST(ROUND(score * ${starsPerLevel} / ${maxLevelScore}.0) AS INTEGER) AS stars
      FROM competition_teams WHERE round_id = ?
    )
    SELECT nickname, score, stars, elapsed_ms AS elapsedMs,
           RANK() OVER (ORDER BY stars DESC, elapsed_ms ASC) AS rank
    FROM teams
    ORDER BY stars DESC, elapsed_ms ASC, nickname COLLATE NOCASE ASC
  `).bind(round.id).all();
  return json({
    started,
    canJoin,
    courseVersion:round.courseVersion,
    includeChallengeTime:round.includeChallengeTime === 1,
    teamCount:results.length,
    teamNames:canJoin && (!started || await isRoundHost(request,round)) ? results.map(team => team.nickname) : [],
    standings:results.filter(team => team.score !== null)
  });
}

async function joinRound(request, db, origin, round) {
  if (round.hostTokenHash === null) return json({error:'This round needs a new invite'}, 410);
  const body = await readJson(request, origin);
  if (body instanceof Response) return body;
  const {id, nickname: name} = body ?? {};
  const nickname = teamName(name);
  if (!isId(id) || !nickname) return json({error:'Invalid team'}, 400);
  await db.prepare(
    'INSERT INTO competition_teams (id, round_id, nickname) VALUES (?, ?, ?) ON CONFLICT DO NOTHING'
  ).bind(id, round.id, nickname).run();
  const team = await db.prepare(
    'SELECT nickname FROM competition_teams WHERE id = ? AND round_id = ? AND nickname = ?'
  ).bind(id, round.id, nickname).first();
  return team ? json({
    nickname:team.nickname,started:roundStarted(round),variedRoutes:round.variedRoutes === 1,
    includeChallengeTime:round.includeChallengeTime === 1,courseVersion:round.courseVersion,
    levelSet:await readLevelSet(db,round.levelSetId)
  })
    : json({error:'Team name is already used in this round'}, 409);
}

async function roundRequest(request, url, db) {
  if (!db) return json({error:'Round storage is unavailable'}, 503);
  try {
    if (url.pathname === '/api/rounds') return await createRound(request, db, url.origin);
    const [, , , roundId, section, ...rest] = url.pathname.split('/');
    if (!isId(roundId) || rest.length || (section !== undefined && section !== 'teams' && section !== 'start')) {
      return json({error:'Round not found'}, 404);
    }
    const method = section ? 'POST' : 'GET';
    if (request.method !== method) return json({error:'Method not allowed'}, 405);
    const round = await readRound(db, roundId);
    if (!round) return json({error:'Round not found'}, 404);
    if (section === 'teams') return await joinRound(request, db, url.origin, round);
    if (section === 'start') return await beginRound(request, db, url.origin, round);
    return await showStandings(db, round, request);
  } catch (error) {
    console.error('Unable to access a competition round', error?.name ?? 'DatabaseError');
    return json({error:'Unable to access the round'}, 503);
  }
}

const maxPinFailures = 5;
const pinLockMs = 30_000;

async function adminLogin(request, env, origin) {
  if (request.method !== 'POST') return json({error:'Method not allowed'}, 405);
  const body = await readJson(request, origin);
  if (body instanceof Response) return body;
  const {ADMIN:admin} = env;
  if (Date.now() < admin.lockedUntil) return json({error:'Too many attempts'}, 429);
  if (typeof body?.pin !== 'string' || body.pin !== admin.pin) {
    if (++admin.failures >= maxPinFailures) {
      admin.failures = 0;
      admin.lockedUntil = Date.now() + pinLockMs;
    }
    return json({error:'Wrong PIN'}, 401);
  }
  admin.failures = 0;
  const token = crypto.randomUUID();
  admin.tokens.add(token);
  return json({token,levelSet:await currentLevelSet(env.DB)});
}

async function saveLevel(request, env, origin) {
  const token = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!env.ADMIN.tokens.has(token)) return json({error:'Admin access is required'}, 401);
  const body = await readJson(request, origin);
  if (body instanceof Response) return body;
  const stage = stages.find(item => stageKey(item) === body?.key);
  if (!stage || (body.level !== null && levelProblem(stage.island,body.level))) {
    return json({error:'Invalid level'}, 400);
  }
  const {levels} = await currentLevelSet(env.DB);
  if (body.level === null) delete levels[body.key];
  else levels[body.key] = body.level;
  await env.DB.prepare('INSERT INTO level_sets (levels) VALUES (?)').bind(JSON.stringify(validLevels(levels))).run();
  return json(await currentLevelSet(env.DB));
}

async function levelRequest(request, url, env) {
  try {
    if (url.pathname === '/api/admin/login') return await adminLogin(request,env,url.origin);
    if (request.method === 'GET') return json(await currentLevelSet(env.DB));
    if (request.method === 'PUT') return await saveLevel(request,env,url.origin);
    return json({error:'Method not allowed'}, 405);
  } catch (error) {
    console.error('Unable to access the levels', error?.name ?? 'DatabaseError');
    return json({error:'Unable to access the levels'}, 503);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/results') {
      if (request.method !== 'POST') return json({error:'Method not allowed'}, 405);
      return saveResult(request, env.DB, url.origin);
    }
    if (url.pathname === '/api/rounds' || url.pathname.startsWith('/api/rounds/')) {
      return roundRequest(request, url, env.DB);
    }
    if (url.pathname === '/api/levels' || url.pathname === '/api/admin/login') return levelRequest(request,url,env);
    return json({error:'Not found'},404);
  }
};
