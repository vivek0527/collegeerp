import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const load = createRequire(import.meta.url);
const { NextRequest } = load('next/server');
process.env.JWT_SECRET = 'gateway-test-only-secret-at-least-32-bytes';
process.env.AI_DEMO_ENABLED = 'false';
const { signJWT } = load('../src/lib/auth.ts');
const { aiGateway } = load('../src/lib/ai/gateway.ts');
const { attendanceAnswer } = load('../src/lib/ai/student-tools.ts');

test('attendance uses exact thresholds and handles empty registers', () => {
  assert.match(attendanceAnswer(0, 0), /no entries/);
  assert.match(attendanceAnswer(6, 10), /next 6 classes/);
  assert.match(attendanceAnswer(3, 4), /reached 75%/);
  assert.match(attendanceAnswer(149, 200), /next 4 classes/);
});

function request(token) {
  return new NextRequest('http://localhost/api/ai/health', {
    headers: token ? { cookie: 'auth_token=' + token } : {},
  });
}

test('opt-in demo answers signed student questions without live AI or database', async () => {
  process.env.AI_ENABLED = 'false';
  process.env.AI_DEMO_ENABLED = 'true';
  try {
    const session = { email: 'demo@example.invalid', name: 'Demo', role: 'STUDENT',
      collegeId: 'mock-college-id', userId: 'mock-student-id' };
    const token = await signJWT(session);
    const chat = new NextRequest('http://localhost/api/ai/assist', { method: 'POST',
      headers: { cookie: 'auth_token=' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ question: 'What is my attendance?' }) });
    delete process.env.AI_INTERNAL_SERVICE_TOKEN;
    assert.equal((await aiGateway(chat, 'assist')).status, 503);
    assert.match((await (await aiGateway(request(token), 'attendance')).json()).answer, /4 of 5/);
    assert.match((await (await aiGateway(request(token), 'fee-balance')).json()).answer, /NPR/);
    const parent = await signJWT({ ...session, role: 'PARENT', userId: 'mock-parent-id' });
    assert.equal((await aiGateway(request(parent), 'attendance')).status, 403);
    assert.equal((await aiGateway(request('invalid'), 'fee-balance')).status, 403);
  } finally {
    process.env.AI_DEMO_ENABLED = 'false';
  }
});

test('disabled gateway is independent of the database and inference server', async () => {
  process.env.AI_ENABLED = 'false';
  assert.equal((await aiGateway(request(), 'health')).status, 404);
});

test('demo free-text questions reach inference with recent turns and scoped records', async (t) => {
  process.env.AI_DEMO_ENABLED = 'true';
  process.env.AI_INTERNAL_SERVICE_TOKEN = 'private-test-service-key-32-characters';
  t.after(() => {
    process.env.AI_DEMO_ENABLED = 'false';
    delete process.env.AI_INTERNAL_SERVICE_TOKEN;
  });
  const token = await signJWT({ role: 'STUDENT', userId: 'mock-student-id', collegeId: 'mock-college-id',
    name: 'Test', email: 'test@example.invalid' });
  const history = [{ role: 'user', content: 'Explain compound interest.' },
    { role: 'assistant', content: 'Interest applies to the accumulated balance.' }];
  const question = 'Can you show an example of how that balance grows?';
  const upstream = t.mock.method(globalThis, 'fetch', async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.deepEqual(payload.history, history);
    assert.equal(payload.question, question);
    assert.deepEqual(payload.records, []);
    return Response.json({ answer: 'Model test response' });
  });
  const req = new NextRequest('http://localhost/api/ai/assist', { method: 'POST',
    headers: { cookie: 'auth_token=' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ question, history }) });
  assert.equal((await (await aiGateway(req, 'assist')).json()).answer, 'Model test response');
  assert.equal(upstream.mock.callCount(), 1);
});

test('enabled gateway requires a signed session', async () => {
  process.env.AI_ENABLED = 'true';
  assert.equal((await aiGateway(request(), 'health')).status, 401);
  assert.equal((await aiGateway(request('invalid'), 'health')).status, 403);
});

test('demo sessions cannot start inference and the offline adapter fails closed', async () => {
  process.env.AI_ENABLED = 'true';
  const session = { email: 'test@example.invalid', name: 'Test', role: 'STUDENT',
    collegeId: 'college', userId: 'mock-student-id' };
  assert.equal((await aiGateway(request(await signJWT(session)), 'assist')).status, 403);
  session.userId = 'missing-user';
  assert.equal((await aiGateway(request(await signJWT(session)), 'assist')).status, 503);
});

test('a new biology question excludes prior campus records and messages', () => {
  const { questionContext } = load('../src/lib/ai/question-context.ts');
  const history = [{role: 'user', content: 'My attendance'}, {role: 'assistant', content: '4 of 5'}];
  assert.deepEqual(questionContext('What are mitochondria?', history), {records: [], history: []});
  assert.deepEqual(questionContext('What if I miss a class?', history).records, ['attendance']);
  assert.deepEqual(questionContext('What are my fees?', history).records, ['fee-balance']);
});

test('study follow-ups include only the immediately relevant exchange', () => {
  const { questionContext } = load('../src/lib/ai/question-context.ts');
  const campus = [{ role: 'user', content: 'My fees' }, { role: 'assistant', content: 'NPR 3500' }];
  const biology = [{ role: 'user', content: 'What are mitochondria?' }, { role: 'assistant', content: 'Organelles.' }];
  assert.deepEqual(questionContext('Explain that more simply', [...campus, ...biology]), { records: [], history: biology });
  assert.deepEqual(questionContext('Explain the cells that make ATP', campus), { records: [], history: [] });
});
