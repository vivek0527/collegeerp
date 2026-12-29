import type { StudentTool } from './student-tools';

type Turn = { role: string; content: string };

function requestedRecords(text: string): StudentTool[] {
  const records: StudentTool[] = [];
  const personal = /\b(my|mine|i|me|owe|outstanding|remaining)\b|मेरो|मलाई|मैले/i.test(text);
  if (personal && /\b(attendance|attend|miss(?:ed)?|absen(?:t|ce))\b|हाजिर|उपस्थिति/i.test(text)) records.push('attendance');
  if (personal && /\b(fees?|tuition|dues|owe|outstanding balance|my balance)\b|शुल्क/i.test(text)) records.push('fee-balance');
  return records;
}

export function questionContext<T extends Turn>(question: string, history: T[]) {
  const followUp = /\b(that|those|above|previous|instead|elaborate|simpler|explain it|give (?:me )?an example|what if|how about)\b|त्यो|त्यस/i.test(question);
  // A follow-up refers to the last exchange. Older replies may contain private
  // records from a different topic.
  const lastQuestion = history.map(turn => turn.role).lastIndexOf('user');
  const recent = lastQuestion < 0 ? [] : history.slice(lastQuestion);
  const records = requestedRecords(question);
  if (!records.length && followUp) {
    const previous = recent.filter(turn => turn.role === 'user').at(-1);
    const implicitRecordFollowUp = /^(?:what (?:about|if)|how (?:about|many|much)|and |why|explain (?:that|it)|tell me more)(?:\b|$)/i.test(question.trim());
    if (previous && implicitRecordFollowUp) records.push(...requestedRecords(previous.content));
  }
  const previousRecords = recent.length ? requestedRecords(recent[0].content) : [];
  const relevant = previousRecords.every(tool => records.includes(tool));
  return { records, history: followUp && relevant ? recent : [] };
}
