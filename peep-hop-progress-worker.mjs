const repo = 'RobPatersonUK/learning-games';
const branch = 'progress';
const origin = 'https://robpatersonuk.github.io';
const progressFiles = new Map([
  ['/progress', 'peep-hop-progress.json'],
  ['/progress/test', 'peep-hop-test-progress.json']
]);
const empty = () => ({ version: 1, baseline: 0, events: [], checkpoint: null });

function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Access-Control-Allow-Origin': origin, 'Cache-Control': 'no-store', Vary: 'Origin' }
  });
}

async function authorised(request, secret) {
  const header = request.headers.get('Authorization') ?? '';
  if (typeof secret !== 'string' || !/^[a-f0-9]{32,128}$/i.test(secret) || header.length > 135) return false;
  const bytes = new TextEncoder();
  const [supplied, expected] = await Promise.all([header, 'Bearer ' + secret]
    .map(value => crypto.subtle.digest('SHA-256', bytes.encode(value))));
  const actual = new Uint8Array(supplied);
  const wanted = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < wanted.length; i++) difference |= actual[i] ^ wanted[i];
  return difference === 0;
}

const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
const isId = value => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);
const isFact = fact => Array.isArray(fact) && (fact.length === 2 || fact.length === 3) &&
  [fact[0], fact[1]].every(value => Number.isInteger(value) && value >= 1 && value <= 12) &&
  (fact.length === 2 || typeof fact[2] === 'boolean');

function cleanBossAnswer(item) {
  if (!item) return null;
  const { fact, mode, answer, correct, elapsedMs, challenge } = item;
  if (!isFact(fact) || fact.length !== 2 || fact.some(value => value < 2) ||
    (mode !== 'choices' && mode !== 'keypad') || !nonnegative(answer) || answer > 999 ||
    correct !== (answer === fact[0] * fact[1]) || !nonnegative(elapsedMs) || typeof challenge !== 'boolean' ||
    (challenge && mode !== 'keypad')) return null;
  return { fact, mode, answer, correct, elapsedMs, challenge };
}

function cleanEvent(item) {
  if (item?.kind === 'run') {
    if (!isId(item.id) || !nonnegative(item.score) || item.score > 10000000 ||
      !nonnegative(item.completedAt) || item.completedAt > Date.now() + 300000) return null;
    const { id, kind, score, completedAt, keypadFacts, masteredFacts, bossAnswers } = item;
    const result = { id, kind, score, completedAt };
    for (const [field, facts, limit] of [['keypadFacts', keypadFacts, 6], ['masteredFacts', masteredFacts, 8]]) {
      if (facts === undefined) continue;
      if (!Array.isArray(facts) || facts.length > limit ||
        !facts.every(fact => isFact(fact) && fact[0] > 1 && fact[1] > 1 && !fact[2])) return null;
      result[field] = facts;
    }
    if (bossAnswers !== undefined) {
      if (!Array.isArray(bossAnswers) || bossAnswers.length < 6 || bossAnswers.length > 8) return null;
      const answers = bossAnswers.map(cleanBossAnswer);
      if (answers.some((answer, index) => !answer || answer.challenge !== (index >= 6))) return null;
      result.bossAnswers = answers;
    }
    return result;
  }
  if (!item || !isId(item.id) || !isId(item.session) || !isFact(item.fact) ||
    !['practising', 'ready', 'recalled', 'mastered'].includes(item.status) ||
    ![item.firstTap, item.quick, item.helpUsed].every(value => typeof value === 'boolean') ||
    !nonnegative(item.peeps) || item.peeps > 9 || !nonnegative(item.round) ||
    !nonnegative(item.completedAt) || item.completedAt > Date.now() + 300000) return null;
  const { id, session, fact, status, firstTap, quick, helpUsed, peeps, round, completedAt } = item;
  if (status !== 'practising' && (!firstTap || !quick || helpUsed)) return null;
  return { id, session, fact, status, firstTap, quick, helpUsed, peeps, round, completedAt };
}

function cleanCheckpoint(item) {
  if (!item || !Number.isInteger(item.tierIndex) || item.tierIndex < 0 || item.tierIndex > 5 ||
    !isFact(item.fact) || !isId(item.roundId) || !nonnegative(item.questionIndex) ||
    !nonnegative(item.completedAt) || item.completedAt > Date.now() + 300000 ||
    !nonnegative(item.earned) || item.earned > 9 ||
    !Array.isArray(item.pendingQuestions) || item.pendingQuestions.length > 150 || !item.pendingQuestions.every(isFact) ||
    !Array.isArray(item.reviewQueue) || item.reviewQueue.length > 144 ||
    !item.reviewQueue.every(review => isFact(review?.fact) && nonnegative(review.due))) return null;
  return {
    tierIndex: item.tierIndex, questionIndex: item.questionIndex, roundId: item.roundId,
    completedAt: item.completedAt, fact: item.fact, earned: item.earned, banked: 0,
    pendingQuestions: item.pendingQuestions, recall: Boolean(item.recall), reviewing: Boolean(item.reviewing),
    reviewQueue: item.reviewQueue.map(({ fact, due }) => ({ fact, due }))
  };
}

function cleanUpdate(body) {
  if (!body || !nonnegative(body.baseline) || !Array.isArray(body.events) || body.events.length > 250) return null;
  const events = body.events.map(cleanEvent);
  const checkpoint = cleanCheckpoint(body.checkpoint);
  if (events.some(event => !event) || (body.checkpoint != null && !checkpoint)) return null;
  return { baseline: body.baseline, events, checkpoint };
}

function merge(current, update) {
  const events = new Map(current.events.map(event => [event.id, event]));
  for (const event of update.events) if (!events.has(event.id)) events.set(event.id, event);
  const left = current.checkpoint;
  const right = update.checkpoint;
  const rightEvent = right && events.get(right.roundId);
  const validCheckpoint = rightEvent && rightEvent.round === right.questionIndex &&
    rightEvent.peeps === right.earned && rightEvent.completedAt === right.completedAt &&
    JSON.stringify(rightEvent.fact) === JSON.stringify(right.fact);
  const newer = validCheckpoint && (!left || (right.tierIndex - left.tierIndex ||
    right.questionIndex - left.questionIndex || right.completedAt - left.completedAt) > 0);
  return {
    version: 1,
    baseline: Math.max(current.baseline, update.baseline),
    events: [...events.values()],
    checkpoint: newer ? right : left
  };
}

function github(url, token, options = {}) {
  return fetch(url, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token,
      'User-Agent': 'Peep-Hop-progress', ...options.headers
    }
  });
}

async function loadProgress(file, token) {
  const response = await github(file + '?ref=' + branch, token);
  if (response.status === 404) return { data: empty() };
  if (!response.ok) throw new Error('GitHub read failed');
  const { sha, content } = await response.json();
  const data = JSON.parse(atob(content.replace(/\s/g, '')));
  if (data.version !== 1 || !Array.isArray(data.events)) throw new Error('Unsupported progress record');
  return { sha, data };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const filename = progressFiles.get(url.pathname);
    if (!filename) return reply({ error: 'Not found' }, 404);
    const file = 'https://api.github.com/repos/' + repo + '/contents/' + filename;
    if (request.headers.get('Origin') !== origin) return reply({ error: 'Origin denied' }, 403);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: {
        'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type', Vary: 'Origin'
      } });
    }
    if (!['GET', 'POST'].includes(request.method)) return reply({ error: 'Method not allowed' }, 405);
    if (!await authorised(request, env.PAIRING_CODE)) return reply({ error: 'Pairing required' }, 401);
    if (!env.GITHUB_TOKEN) return reply({ error: 'Sync is not configured' }, 503);

    try {
      if (request.method === 'GET') return reply((await loadProgress(file, env.GITHUB_TOKEN)).data);
      const text = await request.text();
      if (text.length > 100000) return reply({ error: 'Batch too large' }, 413);
      let update;
      try { update = cleanUpdate(JSON.parse(text)); } catch {}
      if (!update) return reply({ error: 'Invalid round data' }, 400);
      for (let attempt = 0; attempt < 4; attempt++) {
        const { sha, data } = await loadProgress(file, env.GITHUB_TOKEN);
        const merged = merge(data, update);
        if (JSON.stringify(merged) === JSON.stringify(data)) return reply(data);
        const serialized = JSON.stringify(merged);
        if (serialized.length > 950000) return reply({ error: 'Progress file needs archival' }, 507);
        const saved = await github(file, env.GITHUB_TOKEN, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ branch, sha, message: url.pathname === '/progress/test' ? 'Save Peep Hop test progress' : 'Save Peep Hop progress', content: btoa(serialized) })
        });
        if (saved.ok) return reply(merged);
        if (saved.status !== 409 && saved.status !== 422) break;
      }
      return reply({ error: 'GitHub save unavailable' }, 503);
    } catch {
      return reply({ error: 'GitHub sync unavailable' }, 503);
    }
  }
};
