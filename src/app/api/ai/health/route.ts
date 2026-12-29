import type { NextRequest } from 'next/server';
import { aiGateway } from '@/lib/ai/gateway';

export function GET(request: NextRequest) {
  return aiGateway(request, 'health');
}
