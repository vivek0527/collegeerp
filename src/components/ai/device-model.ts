export type ChatMessage = { role: 'user' | 'assistant'; content: string };
export type ModelStatus = 'available' | 'downloadable' | 'downloading' | 'unavailable';

interface ModelSession {
  promptStreaming(text: string, options: { signal: AbortSignal }): ReadableStream<string>;
  destroy(): void;
}

interface DeviceModel {
  availability(): Promise<ModelStatus>;
  create(options: { initialPrompts: { role: string; content: string }[]; signal: AbortSignal;
    monitor(monitor: EventTarget): void }): Promise<ModelSession>;
}

export function deviceModel() {
  return (globalThis as typeof globalThis & { LanguageModel?: DeviceModel }).LanguageModel;
}

export async function askDevice(model: DeviceModel, question: string, history: ChatMessage[],
  records: Promise<string>, signal: AbortSignal, report: (text: string) => void) {
  // Start creation on the submit gesture so Chrome can ask to download its model.
  const session = await model.create({ signal, monitor(monitor) {
    monitor.addEventListener('downloadprogress', event => {
      const loaded = (event as ProgressEvent).loaded;
      if (Number.isFinite(loaded)) report('Downloading browser model: ' + Math.round(100 * loaded) + '%');
    });
  }, initialPrompts: [
    { role: 'system', content: 'Answer only the question asked, in the user’s language. Match the requested depth. For a simple question use a short plain answer. Use headings only when the question calls for them. Use supplied records only for a requested personal fact; if it is unavailable say so.' },
    ...history.slice(-6).map(message => ({ ...message, content: message.content.slice(0, 1500) })),
  ] });
  try {
    signal.throwIfAborted();
    const context = await records;
    signal.throwIfAborted();
    report('Generating an answer…');
    const stream = session.promptStreaming(context ? 'Requested records:\n' + context + '\n\n' + question : question, { signal });
    const reader = stream.getReader();
    let answer = '';
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += value;
        report(answer);
      }
    } finally {
      reader.releaseLock();
    }
    if (!answer.trim()) throw new Error('The browser model returned an empty answer. Please retry.');
    return answer;
  } finally {
    session.destroy();
  }
}
