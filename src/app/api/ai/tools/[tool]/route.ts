import type { NextRequest } from 'next/server';
import { aiGateway } from '@/lib/ai/gateway';

export async function GET(request: NextRequest, context: { params: Promise<{ tool: string }> }) {
  const { tool } = await context.params;
  if (tool !== 'attendance' && tool !== 'fee-balance') return new Response(null, { status: 404 });
  return aiGateway(request, tool);
}
