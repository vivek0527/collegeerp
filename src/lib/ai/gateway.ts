import type { NextRequest } from 'next/server';
import { verifyJWT } from '@/lib/auth';
import prisma from '@/lib/db';
import { questionContext } from './question-context';
import { demoAiEnabled, isDemoAiSession } from './demo-session';
import { demoStudentAnswer } from './demo-tools';
import { studentAnswer, studentTools, type StudentTool } from './student-tools';

const windows = new Map<string, { count: number; until: number }>();
const bodyLimit = 56_000;

function reply(status: number, body: object) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function takeRequest(key: string) {
  const now = Date.now();
  const current = windows.get(key);
  if (current && current.until > now) {
    current.count += 1;
    return current.count <= 20;
  }
  if (windows.size >= 10000) {
    for (const [id, window] of windows) {
      if (window.until <= now) windows.delete(id);
    }
    if (windows.size >= 10000) return false;
  }
  windows.set(key, { count: 1, until: now + 60000 });
  return true;
}

async function readQuestion(request: NextRequest) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bodyLimit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!input || Object.keys(input).some(key => key !== 'question' && key !== 'history') || typeof input.question !== 'string') return null;
    const question = input.question.trim();
    const history = input.history === undefined ? [] : input.history;
    if (!Array.isArray(history) || history.length > 6 || history.some(turn => !turn ||
      !['user', 'assistant'].includes(turn.role) || typeof turn.content !== 'string' ||
      turn.content.length > 1500 || !turn.content.trim())) return null;
    return question.length > 0 && question.length <= 4000 ? { question,
      history: history.map(({ role, content }) => ({ role, content })) } : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function aiGateway(request: NextRequest, operation: 'health' | 'assist' | StudentTool) {
  const live = process.env.AI_ENABLED === 'true';
  if (!live && !demoAiEnabled()) return reply(404, { error: 'AI disabled' });
  const token = request.cookies.get('auth_token')?.value;
  if (!token) return reply(401, { error: 'Sign in required' });
  const session = await verifyJWT(token);
  if (!session?.userId || !session.collegeId) return reply(403, { error: 'Active college account required' });
  const demo = isDemoAiSession(session);
  if (!demo && !live) return reply(404, { error: 'AI disabled' });
  const secret = process.env.JWT_SECRET;
  const secureKey = !!secret && secret.length >= 32 && !secret.startsWith('generate-a-secure-') &&
    !secret.startsWith('super_secret_jwt_token_');
  if (!demo && !secureKey) return reply(503, { error: 'Configure ERP signing key' });
  if (!demo && (session.userId.startsWith('mock-') || session.collegeId.startsWith('mock-')))
    return reply(403, { error: 'Active college account required' });

  try {
    const user = demo ? { id: session.userId, role: session.role } : await prisma.user.findFirst({
      where: { id: session.userId, collegeId: session.collegeId, status: 'ACTIVE' },
      select: { id: true, role: true },
    });
    if (!user || user.role !== session.role) return reply(403, { error: 'Account access changed' });
    if (!takeRequest(user.id)) return reply(429, { error: 'Request limit reached' });
    if (operation !== 'health' && operation !== 'assist') {
      if (user.role !== 'STUDENT' || !studentTools.includes(operation)) return reply(403, { error: 'Student access required' });
      return reply(200, { answer: demo ? await demoStudentAnswer(operation) :
        await studentAnswer(operation, user.id, session.collegeId) });
    }
    const serviceToken = process.env.AI_INTERNAL_SERVICE_TOKEN;
    const question = operation === 'assist' ? await readQuestion(request) : null;
    if (operation === 'assist' && !question) return reply(400, { error: 'Invalid question' });
    if (!serviceToken || serviceToken.length < 32 || !secureKey) return reply(503, {
      error: demo ? 'No chat model is connected. The attendance and fee buttons still work.' : 'AI unavailable'
    });
    const timeout = Number(process.env.AI_REQUEST_TIMEOUT_MS || 60000);
    const context = question && questionContext(question.question, question.history);
    const response = await fetch(new URL('/' + operation, process.env.AI_SERVICE_URL || 'http://localhost:8000'), {
      method: operation === 'assist' ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + serviceToken, 'Content-Type': 'application/json' },
      body: question && context ? JSON.stringify({ question: question.question, history: context.history,
        records: demo && user.role === 'STUDENT' ? await Promise.all(context.records.map(demoStudentAnswer)) : [] }) : undefined,
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(Math.max(1000, Math.min(timeout, 120000))),
    });
    if (response.ok) {
      const data = await response.json();
      if (operation === 'health' && data.ready === true) return reply(200, { ready: true });
      if (operation === 'assist' && typeof data.answer === 'string' && data.answer.trim() &&
          data.answer.length <= 32000) return reply(200, { answer: data.answer });
    }
  } catch {
    // The ERP may deliberately be running with its offline adapter.
  }
  return reply(503, { error: 'AI unavailable' });
}
