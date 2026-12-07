const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('node:http');
const test = require('node:test');
const { configureCoach, createAppServer } = require('../server.cjs');
const { prepareReview, selectPractice } = require('../js/coach-core.js');
require('../js/ai-coach.js');

const { AICoach: AI } = globalThis;
const metrics = {
  scope: 'single solve', timeMs: 1230,
  phases: [{ phase: 'PLL', timeMs: 900, initialPauseMs: 600, executionMs: 300 }],
};
const pllLesson = {
  title: 'PLL Recognition',
  url: 'https://www.cubeskills.com/tutorials/intermediate-last-layer/pll-recognition',
  access: 'free account',
};
const conversation = [
  { role: 'assistant', content: 'Review the PLL pause.' },
  { role: 'user', content: 'How should I practice recognition?' },
];

async function listen(server, t) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('normalizes provider URLs and requires credentials for remote providers', () => {
  const endpoint = (url) => configureCoach(url, 'test-token', 'coach-model').endpoint;
  assert.equal(endpoint('https://api.example'), 'https://api.example/v1/chat/completions');
  assert.equal(endpoint('https://api.example/openai/v1/'), 'https://api.example/openai/v1/chat/completions');
  assert.equal(endpoint('http://localhost:8000/v1/chat/completions?version=2'), 'http://localhost:8000/v1/chat/completions?version=2');
  assert.throws(() => endpoint('https://user:pass@api.example/v1'));
  assert.throws(() => endpoint('http://api.example/v1'));
  assert.throws(() => configureCoach('https://api.example', '', 'coach-model'));
  assert.equal(configureCoach('http://localhost:11434/v1', '', 'coach-model').token, '');
});

test('selects lesson topics using recorded transitions and phase durations', () => {
  assert.deepEqual(selectPractice({
    ...metrics, phases: [...metrics.phases, { phase: 'F2L', timeMs: 300, initialPauseMs: 240 }],
  }).lesson, pllLesson);
  assert.equal(selectPractice({
    ...metrics, cases: [{ phase: 'PLL', case: 'AUF only' }],
  }).lesson.title, 'AUF (Adjusting U Face)');

  const history = {
    scope: 'filtered session history',
    phases: [
      { phase: 'F2L', count: 8, averageMs: 5700, averagePauseMs: 600 },
      { phase: 'OLL', count: 7, averageMs: 1800, averagePauseMs: 900 },
    ],
  };
  const transition = selectPractice(history);
  assert.equal(transition.lesson.title, 'F2L to OLL Transition');
  assert.equal(transition.lesson.access, 'premium');
  assert.match(transition.observation, /900 ms of 1800 ms on average/);
  history.phases[1].averagePauseMs = 300;
  assert.equal(selectPractice(history).lesson.title, 'Efficiency in F2L');
  assert.equal(selectPractice({ ...history, phases: [null, { phase: 'OLL', count: 0 }] }).lesson.title, 'Practicing');
});

test('uses saved coaching preferences across review types and follow-ups', () => {
  const preferences = {
    method: 'Roux', crossColors: ['Blue', 'White', 'Blue', 'Invalid'], focus: 'Move efficiency', token: 'discarded',
  };
  const reviews = [metrics, { ...metrics, scope: 'filtered session history', phases: [] }, {
    scope: 'selected solves', detail: 'times', solves: [{ timeMs: 1230 }],
  }];
  for (const review of reviews) {
    const { messages, lesson } = prepareReview({ ...review, preferences }, conversation);
    assert.deepEqual(JSON.parse(messages[1].content).preferences, {
      method: 'Roux', crossColors: ['White', 'Blue'], focus: 'Move efficiency',
    });
    assert.match(messages[0].content, /preferred solve method and practice focus/);
    assert.deepEqual(messages.slice(2), conversation);
    assert.equal(lesson.title, 'Practicing');
  }
  const { messages, lesson } = prepareReview({ ...metrics, preferences: { method: 'CFOP', focus: 'invalid' } });
  assert.deepEqual(JSON.parse(messages[1].content).preferences, { method: 'CFOP' });
  assert.match(messages[0].content, /equivalent replacements for consecutive turns/);
  assert.deepEqual(lesson, pllLesson);
});

test('detects configured local and browser providers without sending solve data', async (t) => {
  t.after(() => AI.clearBrowserProvider());
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, './api/coach/settings');
    assert.equal(options.method, 'GET');
    assert.equal(options.body, undefined);
    return Response.json({ source: 'none' });
  });
  assert.equal(await AI.providerAvailable(), false);
  for (const source of ['web', 'environment']) {
    fetch.mock.mockImplementationOnce(async () => Response.json({ source }));
    assert.equal(await AI.providerAvailable(), true);
  }
  fetch.mock.mockImplementationOnce(async () => new Response('', { status: 404 }));
  assert.equal(await AI.providerAvailable(), false);
  AI.setBrowserProvider('http://localhost:11434/v1', '', 'test-model');
  assert.equal(await AI.providerAvailable(), true);
  assert.equal(fetch.mock.callCount(), 4);
});

test('the browser sends only metrics to the same-origin route', async (t) => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, './api/coach');
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.redirect, 'error');
    assert.equal(options.signal, controller.signal);
    assert.deepEqual(options.headers, { 'Content-Type': 'application/json' });
    assert.deepEqual(JSON.parse(options.body), metrics);
    return Response.json({ advice: 'Review the PLL pause.', lesson: pllLesson });
  });
  assert.deepEqual(await AI.review(metrics, controller.signal), { advice: 'Review the PLL pause.', lesson: pllLesson });
  fetch.mock.mockImplementationOnce(async () => Response.json({ advice: 'Review the PLL pause.' }));
  assert.deepEqual(await AI.review(metrics, controller.signal), { advice: 'Review the PLL pause.', lesson: null });
  fetch.mock.mockImplementationOnce(async () => Response.json({
    advice: 'Review the PLL pause.', lesson: { ...pllLesson, url: 'https://www.cubeskills.com.example/tutorials/pll' },
  }));
  assert.deepEqual(await AI.review(metrics, controller.signal), { advice: 'Review the PLL pause.', lesson: null });
  fetch.mock.mockImplementationOnce(async () => new Response('', { status: 501 }));
  await assert.rejects(AI.review(metrics, controller.signal), /connect to a provider/);
  fetch.mock.mockImplementationOnce(async (url, options) => {
    assert.equal(url, './api/coach');
    assert.deepEqual(JSON.parse(options.body), { metrics, conversation });
    return Response.json({ advice: 'Name the case before turning.' });
  });
  assert.equal((await AI.review(metrics, controller.signal, conversation)).advice, 'Name the case before turning.');
});

test('direct browser coaching discovers models and sends only selected metrics to the configured provider', async (t) => {
  t.after(() => AI.clearBrowserProvider());
  const endpoint = 'https://provider.example/custom/v1';
  const token = 'browser-test-token';
  const signal = new AbortController().signal;
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, endpoint + '/models');
    assert.deepEqual(options.headers, { Authorization: 'Bearer ' + token });
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    return Response.json({ data: [{ id: 'chat-b' }, { id: 'chat-a' }, { id: 'chat-a' }, null] });
  });
  assert.deepEqual(await AI.providerModels(endpoint, token), ['chat-a', 'chat-b']);
  fetch.mock.mockImplementationOnce(async () => new Response('', { status: 404 }));
  assert.deepEqual(await AI.providerModels(endpoint, token), []);

  AI.setBrowserProvider(endpoint, token, 'chat-a');
  assert.deepEqual(AI.browserSettings(), { endpoint: endpoint + '/chat/completions', model: 'chat-a', persistent: false });
  assert.throws(() => AI.setBrowserProvider('https://other.example/v1', '', 'chat-a'), /valid provider API token/);
  AI.setBrowserProvider(endpoint, '', 'chat-a');
  fetch.mock.mockImplementationOnce(async (url, options) => {
    assert.equal(url, endpoint + '/chat/completions');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.signal, signal);
    assert.deepEqual(options.headers, { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token });
    const { model, messages } = JSON.parse(options.body);
    assert.equal(model, 'chat-a');
    assert.match(messages[0].content, /CubeSkills lesson topic: Practicing/);
    assert.deepEqual(JSON.parse(messages[1].content), {
      scope: 'selected solves', detail: 'times', solves: [{ timeMs: 1250 }],
    });
    return Response.json({ choices: [{ message: { content: ' Practice a steady pace. ' } }] });
  });
  const response = await AI.review({
    scope: 'selected solves', detail: 'times',
    solves: [{ timeMs: 1250, phases: metrics.phases }],
  }, signal);
  assert.equal(response.advice, 'Practice a steady pace.');
  assert.equal(response.lesson.title, 'Practicing');
  fetch.mock.mockImplementationOnce(async (url, options) => {
    const { messages } = JSON.parse(options.body);
    assert.deepEqual(JSON.parse(messages[1].content), metrics);
    assert.deepEqual(messages.slice(2), conversation);
    assert.match(messages[0].content, /answer the latest question directly/);
    return Response.json({ choices: [{ message: { content: 'Name the case before turning.' } }] });
  });
  assert.equal((await AI.review(metrics, signal, conversation)).advice, 'Name the case before turning.');
  fetch.mock.mockImplementationOnce(async () => { throw new TypeError('fetch failed'); });
  await assert.rejects(AI.review(metrics, signal), /browser access \(CORS\)/);
  AI.clearBrowserProvider();
  assert.equal(AI.browserSettings(), null);
});

test('the relay keeps the provider token server-side and rejects cross-origin requests', async (t) => {
  const calls = [];
  let providerStatus = 200;
  const provider = await listen(createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    calls.push({
      path: request.url, token: request.headers.authorization,
      payload: JSON.parse(Buffer.concat(chunks).toString('utf8')),
    });
    response.writeHead(providerStatus, { 'Content-Type': 'application/json' });
    response.end(providerStatus === 200
      ? JSON.stringify({ choices: [{ message: { content: 'Review the PLL pause.' } }] })
      : JSON.stringify({ error: 'provider echoed test-token' }));
  }), t);
  const config = configureCoach(provider, 'test-token', 'coach-model');
  const app = await listen(createAppServer(config), t);
  const endpoint = app + '/api/coach';
  const send = (origin, body = JSON.stringify(metrics)) => fetch(endpoint, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body,
  });

  assert.equal((await send('https://other.example')).status, 403);
  assert.equal((await send(app, JSON.stringify({ ...metrics, padding: 'x'.repeat(17 * 1024) }))).status, 413);
  assert.equal((await fetch(app + '/server.cjs')).status, 404);
  assert.equal((await fetch(app + '/')).status, 200);
  assert.equal((await fetch(app + '/js/ai-coach.js')).status, 200);
  assert.equal(calls.length, 0);

  const response = await send(app);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { advice: 'Review the PLL pause.', lesson: pllLesson });
  assert.equal(calls[0].path, '/v1/chat/completions');
  assert.equal(calls[0].token, 'Bearer test-token');
  assert.equal(calls[0].payload.model, 'coach-model');
  assert.match(calls[0].payload.messages[0].content, /CubeSkills lesson topic: PLL Recognition/);
  assert.match(calls[0].payload.messages[0].content, /PLL initial pause: 600 ms of 900 ms/);
  assert.deepEqual(JSON.parse(calls[0].payload.messages.at(-1).content), metrics);

  const followUp = JSON.stringify({ metrics, conversation });
  assert.equal((await send(app, followUp)).status, 200);
  assert.deepEqual(JSON.parse(calls[1].payload.messages[1].content), metrics);
  assert.deepEqual(calls[1].payload.messages.slice(2), conversation);
  const bad = [{ role: 'system', content: 'Invalid role.' }, conversation[1]];
  assert.equal((await send(app, JSON.stringify({ metrics, conversation: bad }))).status, 400);
  const oversized = [conversation[0], { role: 'user', content: 'x'.repeat(AI.chatLimits.user + 1) }];
  assert.equal((await send(app, JSON.stringify({ metrics, conversation: oversized }))).status, 400);
  assert.equal(calls.length, 2);

  providerStatus = 401;
  const rejected = await send(app);
  assert.equal(rejected.status, 502);
  assert.deepEqual(await rejected.json(), { error: 'The provider rejected the token or model access.' });
});

test('bulk reviews forward only the chosen data, with room for 50 detailed solves', async (t) => {
  const calls = [];
  const provider = await listen(createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    calls.push(JSON.parse(Buffer.concat(chunks).toString('utf8')).messages);
    response.end(JSON.stringify({ choices: [{ message: { content: 'Practice a consistent pace.' } }] }));
  }), t);
  const app = await listen(createAppServer(configureCoach(provider, '', 'coach-model')), t);
  const send = (detail, solves) => fetch(app + '/api/coach', {
    method: 'POST',
    headers: { Origin: app, 'Content-Type': 'application/json' },
    body: JSON.stringify({ scope: 'selected solves', detail, solves, sessionName: 'Keep local' }),
  });
  const phase = (phase, timeMs, initialPauseMs) => ({
    phase, timeMs, initialPauseMs, executionMs: timeMs - initialPauseMs,
  });
  const phases = [
    phase('Cross', 2400, 50), phase('F2L', 4500, 300),
    { ...phase('OLL', 1500, 200), case: 'OLL 27 (Sune)', algorithm: "R U R' U R U2 R'" },
    { ...phase('PLL', 2000, 1200), case: 'T-perm', algorithm: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  ];
  const tracked = { timeMs: 12400, phases, scramble: 'Keep local' };
  const dnf = { timeMs: null };
  const manual = { timeMs: 16300 };

  const times = await send('times', [tracked, dnf, manual]);
  assert.equal(times.status, 200);
  assert.equal((await times.json()).lesson.title, 'Practicing');
  assert.deepEqual(JSON.parse(calls[0][1].content), {
    scope: 'selected solves', detail: 'times', solves: [{ timeMs: 12400 }, dnf, manual],
  });
  assert.match(calls[0][0].content, /chronological order/);

  const longAlgorithm = Array(1024).fill('U2').join(' ');
  const longPhases = phases.map((split) => split.algorithm ? { ...split, algorithm: longAlgorithm } : split);
  const selected = Array.from({ length: 50 }, (_, index) => ({ ...tracked, phases: longPhases, timeMs: tracked.timeMs + index }));
  const detailed = await send('cfop', selected);
  assert.equal(detailed.status, 200);
  assert.deepEqual((await detailed.json()).lesson, pllLesson);
  assert.deepEqual(JSON.parse(calls[1][1].content), {
    scope: 'selected solves', detail: 'cfop',
    solves: selected.map(({ timeMs, phases }) => ({ timeMs, phases })),
  });
  assert.match(calls[1][0].content, /PLL initial pause: 1200 ms of 2000 ms on average/);
  assert.match(calls[1][0].content, /analyze the recorded face turns/);

  assert.equal((await send('cfop', [tracked, { ...dnf, phases }, manual])).status, 200);
  assert.deepEqual(JSON.parse(calls[2][1].content).solves, [{ timeMs: tracked.timeMs, phases }, dnf, manual]);

  assert.equal((await send('cfop', [...selected, tracked])).status, 400);
  assert.equal((await send('cfop', [{ ...tracked, phases: [phase('unknown', 100, 50)] }])).status, 400);
  assert.equal((await send('cfop', [{ ...tracked, phases: [{ ...phases[3], algorithm: 'U hello' }] }])).status, 400);
  assert.equal((await send('cfop', [{ ...tracked, phases: [...longPhases.slice(0, 3), {
    ...longPhases[3], algorithm: longAlgorithm + ' U',
  }] }])).status, 400);
  assert.equal((await send('times', [])).status, 400);
  assert.equal(calls.length, 3);
});

test('web provider settings are same-origin, keep tokens server-side, and restore environment defaults', async (t) => {
  const calls = [];
  const provider = await listen(createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const { model } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    calls.push({ model, authorization: request.headers.authorization });
    response.end(JSON.stringify({ choices: [{ message: { content: 'Practice steady turns.' } }] }));
  }), t);
  const app = await listen(createAppServer(configureCoach(provider, 'environment-token', 'environment-model')), t);
  const settingsUrl = app + '/api/coach/settings';
  const write = (method, origin, body) => fetch(settingsUrl, {
    method, headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const requestAdvice = () => fetch(app + '/api/coach', {
    method: 'POST', headers: { Origin: app, 'Content-Type': 'application/json' }, body: JSON.stringify(metrics),
  });

  const defaults = { source: 'environment', endpoint: '', model: '' };
  assert.deepEqual(await (await fetch(settingsUrl)).json(), defaults);
  const config = { endpoint: provider + '/v1', model: 'web-model', token: 'web-token' };
  assert.equal((await write('PUT', 'https://other.example', config)).status, 403);

  const save = await write('PUT', app, config);
  assert.equal(save.status, 200);
  assert.equal(save.headers.get('cache-control'), 'no-store');
  const saved = { source: 'web', endpoint: config.endpoint + '/chat/completions', model: config.model };
  assert.deepEqual(await save.json(), saved);
  assert.deepEqual(await (await fetch(settingsUrl)).json(), saved);
  assert.equal((await write('PUT', app, { ...config, model: '' })).status, 400);
  assert.equal((await write('DELETE', 'https://other.example')).status, 403);

  assert.equal((await requestAdvice()).status, 200);
  assert.deepEqual(await (await write('DELETE', app)).json(), defaults);
  assert.equal((await requestAdvice()).status, 200);
  assert.deepEqual(calls, [
    { model: 'web-model', authorization: 'Bearer web-token' },
    { model: 'environment-model', authorization: 'Bearer environment-token' },
  ]);
});
