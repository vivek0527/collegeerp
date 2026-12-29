import prisma from '@/lib/db';

export const studentTools = ['attendance', 'fee-balance'] as const;
export type StudentTool = typeof studentTools[number];

export function attendanceAnswer(present: number, total: number) {
  if (!total) return 'Your attendance register has no entries yet.';
  const needed = Math.max(0, 3 * total - 4 * present);
  return `You attended ${present} of ${total} recorded classes (${Math.round(100 * present / total)}%). ` +
    (needed ? `Attend your next ${needed} classes to reach 75%.` : 'You have reached 75% attendance.');
}

export async function studentAnswer(tool: StudentTool, userId: string, collegeId: string) {
  const where = { collegeId, student: { userId, user: { collegeId } } };
  if (tool === 'fee-balance') {
    const fees = await prisma.feeAllocation.aggregate({ where, _sum: { dueAmount: true } });
    const balance = fees._sum.dueAmount;
    return balance === null ? 'You have no recorded fee allocations.' :
      `Your outstanding balance is NPR ${balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}.`;
  }
  const counts = await prisma.attendance.groupBy({ by: ['status'], where, _count: { _all: true } });
  let present = 0;
  let total = 0;
  for (const row of counts) {
    total += row._count._all;
    if (row.status === 'PRESENT' || row.status === 'LATE') present += row._count._all;
  }
  return attendanceAnswer(present, total);
}
