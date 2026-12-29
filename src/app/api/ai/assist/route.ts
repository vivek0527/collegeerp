import type { NextRequest } from 'next/server';
import { aiGateway } from '@/lib/ai/gateway';

export function POST(request: NextRequest) {
  return aiGateway(request, 'assist');
}
