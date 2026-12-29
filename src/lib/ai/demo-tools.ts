import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { demoAttendance } from '@/lib/demo-attendance';
import { attendanceAnswer, type StudentTool } from './student-tools';

export async function demoStudentAnswer(tool: StudentTool) {
  if (tool === 'attendance') return attendanceAnswer(demoAttendance.present, demoAttendance.total);
  const file = path.join(process.cwd(), 'src/lib/mockFeeAllocations.json');
  const rows = JSON.parse(await readFile(file, 'utf8')) as {
    studentId: string; collegeId: string; dueAmount: number;
  }[];
  const amounts = rows.filter(row => row.studentId === 'mock-student-profile-id' &&
    row.collegeId === 'mock-college-id').map(row => row.dueAmount);
  if (!amounts.every(Number.isFinite)) throw new Error('Invalid demo fee data');
  return 'Your outstanding balance is NPR ' + amounts.reduce((a, b) => a + b, 0).toLocaleString('en-IN') + '.';
}
