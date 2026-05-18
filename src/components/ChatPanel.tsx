'use client';

import { useRef, useEffect, useState, KeyboardEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message } from '@/app/page';
import { VoiceState } from '@/lib/useGeminiLive';
import DynamicChart, { ChartConfig } from './DynamicChart';

const SUGGESTED_QUESTIONS = [
  "Give me my 7-day glucose report",
  "Why is my HbA1c still 7.4%?",
  "Why do I feel fatigued after lunch?",
  "What are my most problematic foods?",
  "How is my blood pressure trending?",
  "Summarize my overall health status",
];

interface ChatPanelProps {
  messages: Message[];
  activeTranscript?: string;
  isTyping: boolean;
  voiceState: VoiceState;
  isConnected: boolean;
  isReady: boolean;
  onSend: (text: string) => void;
  onOpenSettings: () => void;
  onVoiceToggle: () => void;
  showTextMode: boolean;
}

export default function ChatPanel({ 
  messages, activeTranscript, isTyping, voiceState, isConnected, isReady, onSend, onOpenSettings, onVoiceToggle, showTextMode 
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, activeTranscript]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || (!isReady && showTextMode)) return;
    setInput('');
    onSend(text);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const markdownComponents = {
    h1: ({ node, ...props }: any) => <h1 className="text-2xl font-extrabold text-emerald-300 tracking-tight mt-5 mb-2" {...props} />,
    h2: ({ node, ...props }: any) => <h2 className="text-xl font-bold text-emerald-200 tracking-tight mt-4 mb-2" {...props} />,
    h3: ({ node, ...props }: any) => <h3 className="text-lg font-semibold text-emerald-100 mt-3 mb-2" {...props} />,
    p: ({ node, ...props }: any) => <p className="mt-2 text-sm leading-relaxed text-slate-300" {...props} />,
    ul: ({ node, ...props }: any) => <ul className="list-disc list-inside ml-4 space-y-1 text-slate-300" {...props} />,
    ol: ({ node, ...props }: any) => <ol className="list-decimal list-inside ml-4 space-y-1 text-slate-300" {...props} />,
    li: ({ node, ...props }: any) => <li className="mt-1 text-sm leading-relaxed text-slate-300" {...props} />,
    strong: ({ node, ...props }: any) => <strong className="font-semibold text-emerald-200" {...props} />,
    em: ({ node, ...props }: any) => <em className="italic text-slate-100" {...props} />,
    code: ({ node, inline, className, children, ...props }: any) => {
      if (inline) {
        return <code className="rounded bg-slate-800 px-1 py-0.5 text-xs text-slate-100" {...props}>{children}</code>;
      }
      return (
        <pre className="rounded-2xl bg-slate-900 p-3 overflow-x-auto text-xs text-slate-200" {...props}>
          <code>{children}</code>
        </pre>
      );
    },
    blockquote: ({ node, ...props }: any) => <blockquote className="border-l-2 border-slate-600 pl-4 italic text-slate-300 my-3" {...props} />,
    a: ({ node, ...props }: any) => <a className="text-sky-300 underline hover:text-sky-200" {...props} />,
    table: ({ node, ...props }: any) => <table className="w-full border-collapse text-sm text-slate-200" {...props} />,
    th: ({ node, ...props }: any) => <th className="border border-slate-700 bg-slate-900 px-3 py-2 text-left text-slate-100" {...props} />,
    td: ({ node, ...props }: any) => <td className="border border-slate-700 px-3 py-2" {...props} />,
    thead: ({ node, ...props }: any) => <thead className="bg-slate-950" {...props} />,
    tbody: ({ node, ...props }: any) => <tbody {...props} />,
  };

  const renderMarkdown = (markdown: string) => (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
      {markdown}
    </ReactMarkdown>
  );

  const renderMessageContent = (text: string) => {
    const rechartsRegex = /```recharts\n([\s\S]*?)```/;
    const match = text.match(rechartsRegex);
    
    if (match) {
      const jsonStr = match[1];
      let config: ChartConfig | null = null;
      try {
        config = JSON.parse(jsonStr);
      } catch (e) {
        console.error("Failed to parse chart JSON", e);
      }
      
      const parts = text.split(match[0]);
      return (
        <div className="flex flex-col gap-3">
          {parts[0] && <div>{renderMarkdown(parts[0].trim())}</div>}
          {config && <DynamicChart config={config} />}
          {parts[1] && <div>{renderMarkdown(parts[1].trim())}</div>}
        </div>
      );
    }
    
    return <div>{renderMarkdown(text)}</div>;
  };

  return (
    <div className="flex flex-col h-full min-h-0 rounded-2xl overflow-hidden"
      style={{ 
        background: 'rgba(15, 17, 23, 0.8)',
        border: '1px solid rgba(30, 39, 54, 0.8)',
      }}>
      
      {/* Mobile voice button */}
      {!showTextMode && isReady && (
        <div className="px-4 py-3 border-b border-slate-800 block md:hidden">
          <button
            onClick={onVoiceToggle}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium text-slate-100 transition-all bg-slate-900/80 border border-slate-700 hover:bg-slate-800"
          >
            <span className="inline-flex h-3.5 w-3.5 rounded-full bg-sky-500" />
            Use voice
          </button>
        </div>
      )}

      {/* Chat header */}
      <div className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: 'rgba(30, 39, 54, 0.8)' }}>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full"
            style={{
              background: isConnected ? '#10b981' : isTyping ? '#f59e0b' : '#64748b',
              boxShadow: isConnected ? '0 0 6px #10b981' : isTyping ? '0 0 6px #f59e0b' : 'none'
            }} />
          <span className="text-sm font-medium text-slate-300">
            {isConnected ? 'Voice Session Active' : isTyping ? 'AI is thinking...' : 'Conversation'}
          </span>
        </div>
        {messages.length > 0 && (
          <span className="text-xs text-slate-600">{messages.length} messages</span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ minHeight: 0 }}>
        
        {/* Empty state */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-6 py-8">
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(14,165,233,0.2), rgba(99,102,241,0.2))', border: '1px solid rgba(14,165,233,0.2)' }}>
                <svg className="w-7 h-7 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
                </svg>
              </div>
              {!isReady ? (
                <>
                  <p className="text-slate-300 font-medium text-sm">Get Started</p>
                  <p className="text-slate-500 text-xs mt-1 max-w-xs">Configure your Gemini API key and load patient data to begin</p>
                  <button
                    onClick={onOpenSettings}
                    className="mt-3 px-4 py-2 rounded-lg text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
                    style={{ background: 'rgba(14,165,233,0.1)', border: '1px solid rgba(14,165,233,0.2)' }}
                  >
                    Open Settings →
                  </button>
                </>
              ) : (
                <>
                  <p className="text-slate-300 font-medium text-sm">Ask me anything</p>
                  <p className="text-slate-500 text-xs mt-1">
                    {showTextMode ? 'Type your question below' : 'Use voice or type below'}
                  </p>
                </>
              )}
            </div>

            {isReady && showTextMode && (
              <div className="w-full max-w-md">
                <p className="text-xs text-slate-600 text-center mb-2">Suggested questions</p>
                <div className="grid grid-cols-1 gap-2">
                  {SUGGESTED_QUESTIONS.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => onSend(q)}
                      className="text-left px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-all hover:scale-[1.01]"
                      style={{ 
                        background: 'rgba(255,255,255,0.03)', 
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Message list */}
        {messages.map((msg, i) => (
          <div
            key={msg.id}
            className={`flex gap-2 animate-slide-up ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {/* Avatar */}
            <div className="flex-shrink-0 mt-1">
              {msg.role === 'user' ? (
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #0369a1, #075985)' }}>U</div>
              ) : (
                <div className="w-7 h-7 rounded-full flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                  <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z"/>
                  </svg>
                </div>
              )}
            </div>

            {/* Bubble */}
            <div className={`max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
              <div
                className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user' ? 'message-user text-white rounded-tr-sm' : 'message-assistant text-slate-200 rounded-tl-sm'
                }`}
              >
                {renderMessageContent(msg.text)}
              </div>
              <span className="text-xs text-slate-600 px-1">{formatTime(msg.timestamp)}</span>
            </div>
          </div>
        ))}

        {/* Active Streaming Transcript (for Voice mode) */}
        {activeTranscript && (
          <div className="flex gap-2 animate-fade-in flex-row">
            <div className="flex-shrink-0 mt-1">
              <div className="w-7 h-7 rounded-full flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                <svg className="w-3.5 h-3.5 text-white animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z"/>
                </svg>
              </div>
            </div>
            <div className="max-w-[80%] items-start flex flex-col gap-1">
              <div className="px-4 py-2.5 rounded-2xl text-sm leading-relaxed message-assistant text-slate-200 rounded-tl-sm opacity-90 border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                {renderMessageContent(activeTranscript)}
              </div>
            </div>
          </div>
        )}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex gap-2 animate-fade-in">
            <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
              <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z"/>
              </svg>
            </div>
            <div className="message-assistant rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 typing-dot" />
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 typing-dot" />
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 typing-dot" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="p-3 border-t" style={{ borderColor: 'rgba(30, 39, 54, 0.8)' }}>
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              !isReady ? 'Set up API key and patient data first...' :
              isConnected ? 'Type or speak your question...' :
              'Ask about glucose, medications, symptoms...'
            }
            disabled={!isReady}
            rows={1}
            className="flex-1 resize-none rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              minHeight: 42,
              maxHeight: 100,
              lineHeight: '1.5',
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || !isReady}
            className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl transition-all hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
            style={{
              background: input.trim() && isReady 
                ? 'linear-gradient(135deg, #0ea5e9, #6366f1)' 
                : 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
