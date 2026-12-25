import { FormEvent, Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, SendHorizontal, X } from 'lucide-react';
import {
  MAX_CHAT_TURNS,
  MAX_MESSAGE_CHARS,
  SUGGESTED_PROMPTS,
  parseSseChunk,
  type ChatMessage,
} from '../utils/chatContext';
import {
  generateLocalPortfolioReply,
  shouldUseStaticBotFallback,
} from '../utils/portfolioBotFallback';
import { RoboDogAvatar, RoboDogMascot } from './RoboDogMascot';

interface PortfolioChatbotProps {
  hidden?: boolean;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm Moiz's portfolio assistant. Ask me about his Unity 6 runner, 3D web projects, tech stack, education, or how to get in touch.",
};

/** Safe inline bold parser (**text**) producing pure React nodes without raw HTML. */
function renderInlineBold(line: string, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={`${keyPrefix}-t-${idx}`}>{part}</Fragment>;
  });
}

/** Safe lightweight markdown-like renderer for assistant text (paragraphs + "- " bullets + **bold**). */
function renderSafeMessage(text: string) {
  const lines = text.split(/\r?\n/);
  const blocks: { type: 'p' | 'ul'; lines: string[] }[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const isBullet = /^[-*•]\s+/.test(line);
    const cleaned = isBullet ? line.replace(/^[-*•]\s+/, '') : line;
    const last = blocks[blocks.length - 1];
    if (isBullet) {
      if (last && last.type === 'ul') last.lines.push(cleaned);
      else blocks.push({ type: 'ul', lines: [cleaned] });
    } else {
      if (last && last.type === 'p') last.lines.push(cleaned);
      else blocks.push({ type: 'p', lines: [cleaned] });
    }
  }

  return (
    <div className="space-y-1.5">
      {blocks.map((block, bIdx) =>
        block.type === 'ul' ? (
          <ul key={`b-${bIdx}`} className="list-disc space-y-1 pl-4">
            {block.lines.map((item, iIdx) => (
              <li key={`li-${bIdx}-${iIdx}`}>{renderInlineBold(item, `${bIdx}-${iIdx}`)}</li>
            ))}
          </ul>
        ) : (
          <p key={`b-${bIdx}`}>
            {block.lines.map((item, iIdx) => (
              <Fragment key={`p-${bIdx}-${iIdx}`}>
                {iIdx > 0 && <br />}
                {renderInlineBold(item, `${bIdx}-${iIdx}`)}
              </Fragment>
            ))}
          </p>
        )
      )}
    </div>
  );
}

export function PortfolioChatbot({ hidden = false }: PortfolioChatbotProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (open && !hidden) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
      return () => window.clearTimeout(timer);
    }
  }, [open, hidden]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = useCallback(
    async (rawText: string, overrideHistory?: ChatMessage[]) => {
      const text = rawText.trim();
      if (!text || loading) return;

      const baseMessages = overrideHistory ?? messages;
      const userMsg: ChatMessage = {
        id: `u-${nextIdRef.current++}`,
        role: 'user',
        text: text.slice(0, MAX_MESSAGE_CHARS),
      };

      const historyForApi = [...baseMessages, userMsg]
        .filter((m) => m.id !== 'welcome' && !m.error)
        .slice(-MAX_CHAT_TURNS)
        .map(({ role, text: msgText }) => ({ role, text: msgText }));

      const assistantId = `a-${nextIdRef.current++}`;
      setMessages([...baseMessages, userMsg]);
      setInput('');
      setLastFailedPrompt(null);
      setLoading(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: historyForApi }),
          signal: controller.signal,
        });

        const contentType = res.headers.get('content-type') || '';

        // Static hosts like GitHub Pages return 404/405/HTML for POST /api/chat;
        // respond instantly using verified portfolio data instead of showing an error.
        if (shouldUseStaticBotFallback(res.status, contentType)) {
          const localReply = generateLocalPortfolioReply(text);
          setMessages((prev) => [
            ...prev,
            { id: assistantId, role: 'assistant', text: localReply },
          ]);
          return;
        }

        if (!res.ok) {
          const errPayload = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(
            errPayload?.error || 'Unable to get a reply right now. Please try again.'
          );
        }

        // Stream SSE text chunks live so first words show almost instantly
        if (contentType.includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let fullText = '';
          let bubbleAdded = false;

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const parsed = parseSseChunk(buffer);
            buffer = parsed.remainder;

            if (parsed.error) {
              throw new Error(parsed.error);
            }

            if (parsed.deltas.length > 0) {
              fullText += parsed.deltas.join('');
              if (!bubbleAdded) {
                bubbleAdded = true;
                setMessages((prev) => [
                  ...prev,
                  { id: assistantId, role: 'assistant', text: fullText },
                ]);
              } else {
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, text: fullText } : m))
                );
              }
            }
          }

          if (!fullText.trim()) {
            throw new Error('Could not generate a response right now. Please try again.');
          }
        } else {
          const payload = (await res.json().catch(() => null)) as {
            reply?: string;
            error?: string;
          } | null;
          if (!payload?.reply) {
            const localReply = generateLocalPortfolioReply(text);
            setMessages((prev) => [
              ...prev,
              { id: assistantId, role: 'assistant', text: localReply },
            ]);
            return;
          }
          setMessages((prev) => [
            ...prev,
            { id: assistantId, role: 'assistant', text: payload.reply! },
          ]);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        // Network failure (offline / unreachable backend) falls back to local portfolio guide
        if (err instanceof TypeError) {
          const localReply = generateLocalPortfolioReply(text);
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== assistantId),
            { id: assistantId, role: 'assistant', text: localReply },
          ]);
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach the assistant right now. Please try again.';
        setLastFailedPrompt(text);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== assistantId),
          {
            id: `e-${nextIdRef.current++}`,
            role: 'assistant',
            text: message,
            error: true,
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setLoading(false);
    setLastFailedPrompt(null);
    setMessages([WELCOME_MESSAGE]);
  };

  const handleRetry = () => {
    if (!lastFailedPrompt || loading) return;
    const retryText = lastFailedPrompt;
    const cleaned = messages.filter((m) => !m.error);
    if (
      cleaned.length > 1 &&
      cleaned[cleaned.length - 1].role === 'user' &&
      cleaned[cleaned.length - 1].text === retryText
    ) {
      cleaned.pop();
    }
    void sendMessage(retryText, cleaned);
  };

  if (hidden) return null;

  const showSuggestions = messages.length <= 1 && !loading;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end sm:bottom-6 sm:right-6">
      {open && (
        <section
          role="dialog"
          aria-label="Muhammad Moiz AI Assistant"
          data-testid="chatbot-panel"
          className="mb-3 flex h-[min(520px,calc(100dvh-7.25rem))] w-[calc(100vw-2.5rem)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-[#E2E2F0] bg-white/95 shadow-[0_24px_60px_rgba(17,17,32,0.18)] backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-white/[0.12] dark:bg-[#11111B]/95 dark:shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#E2E2F0] px-4 py-3 dark:border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <RoboDogAvatar />
              <div className="leading-tight">
                <h2 className="font-display text-sm font-bold text-[#111120] dark:text-[#F4F4F8]">
                  Ask Moiz&apos;s AI
                </h2>
                <p className="text-[11px] text-[#55556D] dark:text-[#9494AC]">
                  Fast answers · projects &amp; skills
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset conversation"
                title="Reset conversation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#55556D] transition-colors hover:bg-[#F2F2FA] hover:text-[#111120] dark:text-[#9494AC] dark:hover:bg-white/[0.08] dark:hover:text-[#F4F4F8]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI chat"
                title="Close chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#55556D] transition-colors hover:bg-[#F2F2FA] hover:text-[#111120] dark:text-[#9494AC] dark:hover:bg-white/[0.08] dark:hover:text-[#F4F4F8]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5 text-[13px] leading-relaxed">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 ${
                    msg.role === 'user'
                      ? 'rounded-br-sm bg-[#2563EB] text-white dark:bg-[#38BDF8] dark:text-[#090910]'
                      : msg.error
                        ? 'rounded-bl-sm border border-[#E11D48]/30 bg-[#E11D48]/8 text-[#9F1239] dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10 dark:text-[#FECDD3]'
                        : 'rounded-bl-sm bg-[#F2F2FA] text-[#111120] dark:bg-white/[0.07] dark:text-[#E8E8F2]'
                  }`}
                >
                  {msg.role === 'user' ? msg.text : renderSafeMessage(msg.text)}
                  {msg.error && lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="mt-2 inline-flex items-center text-xs font-semibold underline underline-offset-2 transition-opacity hover:opacity-80"
                    >
                      Try again
                    </button>
                  )}
                </div>
              </div>
            ))}

            {showSuggestions && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-[#E2E2F0] bg-white px-2.5 py-1.5 text-left text-[11.5px] font-medium text-[#37374F] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-white/[0.1] dark:bg-white/[0.03] dark:text-[#C8C8DA] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && messages[messages.length - 1]?.role !== 'assistant' && (
              <div className="flex justify-start" aria-live="polite" aria-label="Assistant is typing">
                <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm bg-[#F2F2FA] px-3.5 py-3 dark:bg-white/[0.07]">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB] [animation-delay:-0.2s] dark:bg-[#38BDF8]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB] [animation-delay:-0.1s] dark:bg-[#38BDF8]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E11D48] dark:bg-[#FB7185]" />
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E2E2F0] bg-white/80 p-3 dark:border-white/[0.08] dark:bg-[#0D0D16]/80"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={MAX_MESSAGE_CHARS}
              placeholder="Ask about projects, skills, CV..."
              aria-label="Message Moiz's AI assistant"
              disabled={loading}
              className="flex-1 rounded-xl border border-[#E2E2F0] bg-[#F7F7FC] px-3 py-2 text-[13px] text-[#111120] placeholder-[#7B7B94] outline-none transition-colors focus:border-[#2563EB] disabled:opacity-60 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-[#F4F4F8] dark:placeholder-[#7A7A95] dark:focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#E11D48] text-white shadow-sm transition-transform hover:scale-[1.03] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 dark:from-[#38BDF8] dark:to-[#FB7185] dark:text-[#090910]"
            >
              <SendHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating robotic dog mascot launcher */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close AI assistant chat' : "Chat with Moiz's AI assistant"}
        data-testid="chatbot-launcher"
        className={`group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 dark:focus-visible:ring-[#38BDF8] dark:focus-visible:ring-offset-[#090910] ${
          open
            ? 'inline-flex h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#E11D48] px-4 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(37,99,235,0.28)] transition-transform hover:-translate-y-0.5 dark:from-[#38BDF8] dark:to-[#FB7185] dark:text-[#090910]'
            : 'rounded-2xl bg-transparent p-0'
        }`}
      >
        {open ? (
          <>
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Close</span>
          </>
        ) : (
          <RoboDogMascot />
        )}
      </button>
    </div>
  );
}
