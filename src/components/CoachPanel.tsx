import { useEffect, useMemo, useRef, useState } from 'react';
import { REACTION_MAP, REACTIONS } from '../data/reactions';
import { answerQuestion } from '../lib/ai';
import { cn } from '../lib/cn';
import { useGameStore } from '../store/gameStore';

const QUICK_QUESTIONS = ['为什么需要这个条件？', '这个反应有什么现象？', '生成物是什么？'];

export default function CoachPanel() {
  const messages = useGameStore((state) => state.messages);
  const activeReactionId = useGameStore((state) => state.activeReactionId);
  const pushCoach = useGameStore((state) => state.pushCoach);
  const pushUser = useGameStore((state) => state.pushUser);
  const mastered = useGameStore((state) => state.mastered);

  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  const reaction = useMemo(
    () => (activeReactionId ? REACTION_MAP[activeReactionId] ?? null : null),
    [activeReactionId],
  );

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length, typing]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || typing) return;
    pushUser(text);
    setInput('');
    setTyping(true);
    timerRef.current = window.setTimeout(() => {
      pushCoach(answerQuestion(reaction, text), 'neutral');
      setTyping(false);
    }, 680);
  };

  return (
    <section className="card flex flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-teal-600 font-equation text-[13px] text-white">
            AI
          </div>
          <div>
            <div className="text-sm font-semibold text-ink">AI 助教</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-teal-500" />
              本地知识推理 · 围绕当前反应
            </div>
          </div>
        </div>
        <span className="tag">实验答疑</span>
      </div>

      <div
        ref={scrollRef}
        className="mt-4 max-h-[248px] min-h-[132px] space-y-3 overflow-y-auto px-5 pb-2"
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              'flex',
              message.role === 'user' ? 'justify-end' : 'justify-start',
            )}
          >
            <div
              className={cn(
                'max-w-[92%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[12px] leading-relaxed',
                message.role === 'user'
                  ? 'rounded-tr-md bg-ink text-paper'
                  : 'rounded-tl-md border bg-[#faf8f3] text-ink/90',
                message.role === 'coach' && message.tone === 'good' && 'border-teal-200',
                message.role === 'coach' && message.tone === 'warn' && 'border-flame-200',
                message.role === 'coach' && message.tone === 'neutral' && 'border-line',
              )}
            >
              {message.text}
            </div>
          </div>
        ))}
        {typing ? (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-line bg-[#faf8f3] px-4 py-3">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-ink/45" />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-ink/45"
                style={{ animationDelay: '0.15s' }}
              />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-ink/45"
                style={{ animationDelay: '0.3s' }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {reaction ? (
        <div className="flex flex-wrap gap-1.5 px-5 pt-1">
          {QUICK_QUESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => ask(question)}
              disabled={typing}
              className="rounded-full border border-line bg-white px-2.5 py-1.5 text-[10px] text-muted transition hover:border-teal-300 hover:text-teal-700 disabled:opacity-40"
            >
              {question}
            </button>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(input);
        }}
        className="mt-3 flex items-center gap-2 border-t border-line px-4 py-3"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={reaction ? '问问这个反应的条件、现象或产物…' : '先开始一个反应，再向我提问…'}
          className="h-9 min-w-0 flex-1 rounded-full bg-[#f7f4ed] px-4 text-[12px] text-ink outline-none ring-0 transition placeholder:text-muted/70 focus:bg-[#f3efe6]"
        />
        <button
          type="submit"
          disabled={typing || !input.trim()}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-paper transition hover:bg-teal-800 disabled:opacity-30"
          aria-label="发送"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 12h15M13 6l6 6-6 6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </form>

      <div className="border-t border-line px-5 py-3">
        <div className="flex items-center justify-between text-[10px] text-muted">
          <span>反应知识覆盖</span>
          <span className="font-medium text-ink">
            {mastered.length} / {REACTIONS.length}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#f1eee7]">
          <div
            className="h-full rounded-full bg-teal-500 transition-all duration-500"
            style={{ width: `${(mastered.length / REACTIONS.length) * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}
