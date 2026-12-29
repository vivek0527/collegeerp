'use client';

import { useEffect, useRef, useState } from 'react';
import { askDevice, deviceModel, type ChatMessage, type ModelStatus } from './device-model';
import { BookOpen, CalendarCheck, Wallet, ArrowUp, X, Square } from 'lucide-react';
import styles from './CampusAssistant.module.css';
import { questionContext } from '@/lib/ai/question-context';

const prompts = [
  ['How do mitochondria help cells use energy?', 'How can I remember what I read?'],
  ['Explain recursion with a small example.', 'How do speed and velocity differ?'],
  ['How do I build a weekly revision plan?', 'Why do seasons change?'],
  ['How does compound interest work?', 'Give me a practice question on probability.'],
];

export default function CampusAssistant({ student, available, demo }: { student: boolean; available: boolean; demo: boolean }) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => { activeRequest.current?.abort(); }, []);
  const [history, setHistory] = useState<(ChatMessage & { source?: string })[]>([]);
  const [group, setGroup] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (!open || !available || busy || paused || hovered || question || history.length) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const timer = window.setInterval(() => {
      if (!motion.matches && !document.hidden) setGroup(index => (index + 1) % prompts.length);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [open, available, busy, paused, hovered, question, history.length]);
  const feed = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => {
    if (follow.current && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [history, answer, open]);
  function close() { setOpen(false); setPaused(false); setHovered(false); requestAnimationFrame(() => launcher.current?.focus()); }
  const [modelStatus, setModelStatus] = useState<ModelStatus>('unavailable');
  useEffect(() => {
    let active = true;
    if (open && demo) deviceModel()?.availability().then(status => {
      if (active) setModelStatus(status);
    }).catch(() => {});
    return () => { active = false; };
  }, [open, demo]);

  async function record(tool: 'attendance' | 'fee-balance', signal: AbortSignal) {
    const response = await fetch('/api/ai/tools/' + tool, { signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not read the record.');
    if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('The record could not be loaded.');
    return data.answer;
  }

  async function ask(tool?: 'attendance' | 'fee-balance', prompt = question.trim()) {
    if (activeRequest.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    activeRequest.current = controller;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const report = (text: string) => {
      if (signal.aborted) return;
      setAnswer(text);
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(new DOMException('Model timed out', 'TimeoutError')), 90000);
    };
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      activeRequest.current = null;
      setBusy(false);
      setAnswer(signal.reason?.name === 'TimeoutError' ? 'No progress for 90 seconds. Please retry your question.' : 'Stopped.');
    }, { once: true });
    follow.current = true;
    setBusy(true);
    report(tool ? 'Reading your record…' : 'Contacting the study model…');
    try {
      let content: string;
      const model = demo && modelStatus !== 'unavailable' && deviceModel();
      if (tool) {
        content = await record(tool, signal);
      } else if (model) {
        report(modelStatus === 'available' ? 'Starting the browser model…' : 'Preparing the browser model download…');
        const recordSignal = AbortSignal.any([signal, AbortSignal.timeout(5000)]);
        const context = questionContext(prompt, history);
        const records = student ? Promise.all(context.records.map(tool => record(tool, recordSignal)))
          .then(values => values.join('\n')).catch(() => 'Requested record unavailable.') : Promise.resolve('');
        content = await askDevice(model, prompt, context.history, records, signal, report);
        if (signal.aborted) return;
        setModelStatus('available');
      } else {
        const response = await fetch('/api/ai/assist', { signal, method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: prompt, history: history.slice(-6).map(m => ({ role: m.role, content: m.content.slice(0, 1500) })) }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'The study model is unavailable.');
        content = data.answer;
      }
      if (signal.aborted) return;
      setAnswer('');
      const source = tool ? (demo ? 'Demo record' : 'College record') : model ? 'Browser model' : 'College AI service';
      const label = tool === 'attendance' ? 'My attendance' : tool === 'fee-balance' ? 'My fee balance' : prompt;
      setHistory(previous => [...previous, { role: 'user', content: label }, { role: 'assistant', content, source }]);
      if (!tool) setQuestion('');
    } catch (error) {
      if (!signal.aborted) setAnswer(error instanceof Error ? error.message : 'Could not reach Campus Intelligence.');
    } finally {
      clearTimeout(timer);
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setBusy(false);
      }
    }
  }

  return <aside className={styles.assistant} aria-label="Campus Intelligence" onKeyDown={event => {
    if (open && event.key === 'Escape') close();
  }}>
    {open ? <section className={styles.panel} id="campus-assistant" aria-labelledby="campus-title">
      <header className={styles.header}>
        <span className={styles.mark}><BookOpen size={22} aria-hidden="true" /></span>
        <div><h2 id="campus-title">Campus assistant</h2>
          <small>{demo ? 'Sample account' : 'College portal'}</small></div>
        <button type="button" className={styles.close} aria-label="Close assistant" onClick={close}><X size={19} /></button>
      </header>
      {available ? <>
        <div className={styles.feed} ref={feed} aria-label="Conversation" onScroll={event => {
          const el = event.currentTarget;
          follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 48;
        }}>
          {!history.length && !busy && !question && <section className={styles.suggestions} aria-label="Suggested questions"
            onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)} onFocus={() => setPaused(true)}>
            <div className={styles.suggestionBar}><strong>Try a question</strong>
              <button type="button" onClick={() => setGroup(index => (index + 1) % prompts.length)}>Show others</button>
            </div>
            {prompts[group].map(prompt => <button key={prompt} className={styles.suggestion} type="button"
              onClick={() => void ask(undefined, prompt)}>{prompt}<ArrowUp size={15} /></button>)}
          </section>}
          {student && <div className={styles.records}>
            <button disabled={busy} onClick={() => ask('attendance')}><CalendarCheck size={16} /> My attendance</button>
            <button disabled={busy} onClick={() => ask('fee-balance')}><Wallet size={16} /> My fee balance</button>
          </div>}
          {history.map((message, index) => <article key={index} className={message.role === 'user' ? styles.user : styles.reply}>
            <small>{message.role === 'user' ? 'You' : message.source}</small><p>{message.content}</p>
          </article>)}
          {answer && <p role="status" className={styles.status}>{answer}</p>}
        </div>
        <form className={styles.composer} onSubmit={event => { event.preventDefault(); if (!busy && question.trim()) void ask(); }}>
          <textarea ref={input} aria-label="Question for Campus Intelligence" placeholder="Ask about your studies…" value={question}
            disabled={busy} maxLength={4000} rows={2} onChange={event => setQuestion(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault(); event.currentTarget.form?.requestSubmit();
            } }} />
          {busy ? <button type="button" onClick={() => activeRequest.current?.abort()}><Square size={13} /> Stop</button> :
            <button type="submit" disabled={!question.trim()}>{modelStatus === 'downloadable' ? 'Download model and ask' : 'Ask'} <ArrowUp size={16} /></button>}
        </form>
      </> : <p className={styles.status}>Study questions require an enabled AI session.</p>}
    </section> : <button ref={launcher} className={styles.launcher} aria-expanded={false}
      onClick={() => { setGroup(index => (index + 1) % prompts.length); setOpen(true); }}><BookOpen size={19} /> Campus assistant</button>}
  </aside>;
}
