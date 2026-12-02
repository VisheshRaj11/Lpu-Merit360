import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  MessageSquare,
  Send,
  Sparkles,
  BookOpen,
  Check,
  Globe,
  Loader2,
  RotateCcw,
  Bot,
  User,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export const ChatbotPanel = () => {
  const toast = useToast();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hello! I am your LPU Merit360 Policy AI assistant. Ask me anything about admission slabs, scholarship retention CGPA, sports quotas, or DigiLocker verification in English, Hindi, or Punjabi.",
      citations: ['LPU Admission & Scholarship Guidelines 2026, §1.1'],
    },
  ]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const quickPrompts = [
    {
      label: 'Sports Quota Waiver',
      text: 'Does state sports representation qualify for Tier-1 waiver in B.Tech?',
    },
    {
      label: 'CGPA Retention',
      text: 'What CGPA is required to retain my scholarship in 2nd year?',
    },
    {
      label: 'Stacking Board Marks',
      text: 'Can Class 12 board marks be stacked with LPUNEST score?',
    },
    {
      label: 'Defense Personnel Ward',
      text: 'What is the scholarship benefit for wards of defense personnel?',
    },
    {
      label: 'Attendance Criteria',
      text: 'What is the minimum attendance required to maintain scholarship eligibility?',
    },
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (messageText = null) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || loading) return;

    const userMessage = { role: 'user', content: textToSend };
    setMessages((prev) => [...prev, userMessage]);
    if (!messageText) setInput('');
    setLoading(true);

    try {
      const res = await api.post('/policies/chat/', {
        message: textToSend,
        language: language,
      });

      const assistantMessage = {
        role: 'assistant',
        content: res.data.answer,
        citations: res.data.citations || [],
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error(err);
      toast.error('AI Error', 'Failed to retrieve grounded policy response.');
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          "Conversation restarted. Feel free to ask any question regarding LPU admissions, scholarship policies, and document verification.",
        citations: ['LPU Admission & Scholarship Guidelines 2026, §1.1'],
      },
    ]);
    toast.info('Chat Cleared', 'Conversation history has been reset.');
  };

  return (
    <div className="max-w-4xl mx-auto py-1 sm:py-2 flex flex-col h-[calc(100vh-215px)] min-h-[460px] sm:min-h-[540px]">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-3 border-b border-white/10 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[#FF5722] tracking-wider uppercase">
              Grounded Policy Assistant
            </span>
            <span className="text-neutral-500">·</span>
            <Badge variant="verified" size="sm">
              <ShieldCheck className="w-3 h-3 mr-1 inline" /> Strict Citations Only
            </Badge>
          </div>
          <h1 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-neutral-100 mt-0.5">
            Admission & Scholarship AI
          </h1>
        </div>

        {/* Controls: Language Selector + Reset Button */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center p-1 rounded-full bg-[#181A22] border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition-all text-xs ${
                language === 'en'
                  ? 'bg-[#FF5722] text-white font-medium shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition-all text-xs ${
                language === 'hi'
                  ? 'bg-[#FF5722] text-white font-medium shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              हिन्दी
            </button>
            <button
              type="button"
              onClick={() => setLanguage('pa')}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition-all text-xs ${
                language === 'pa'
                  ? 'bg-[#FF5722] text-white font-medium shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              ਪੰਜਾਬੀ
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetChat}
            title="Reset Conversation"
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Chat Shell */}
      <div className="flex-1 bg-[#12141A] border border-white/10 rounded-2xl sm:rounded-3xl shadow-xl flex flex-col overflow-hidden">
        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={idx}
                className={`flex gap-2.5 sm:gap-3.5 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FF5722]/15 border border-[#FF5722]/30 flex items-center justify-center shrink-0 mt-0.5 text-[#FF5722]">
                    <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                )}

                <div
                  className={`flex flex-col max-w-[88%] sm:max-w-[78%] ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`rounded-2xl p-3 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#FF5722] text-white rounded-tr-xs shadow-md'
                        : 'bg-[#181A22] border border-white/10 text-neutral-200 rounded-tl-xs shadow-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>

                    {/* Citations block for assistant answers */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] text-neutral-400">
                        <span className="font-semibold text-neutral-300 flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-emerald-400" /> Source:
                        </span>
                        {msg.citations.map((cite, cIdx) => (
                          <span
                            key={cIdx}
                            className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-mono text-[10px]"
                          >
                            {cite}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5 text-neutral-300">
                    <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#181A22] border border-white/10 max-w-sm">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF5722]" />
              <span className="text-xs text-neutral-300">
                Grounded search through university policy index...
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Quick Prompt Pills (Horizontal scrolling on mobile) */}
        <div className="px-3 sm:px-4 py-2 border-t border-white/5 bg-[#0D0E12]/60 overflow-x-auto no-scrollbar flex items-center gap-2">
          <span className="text-[10px] uppercase font-bold text-neutral-400 shrink-0">
            Suggested:
          </span>
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(qp.text)}
              className="text-xs whitespace-nowrap px-2.5 sm:px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white transition-colors shrink-0"
            >
              {qp.label}
            </button>
          ))}
        </div>

        {/* Bottom Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-2.5 sm:p-3.5 bg-[#14161E] border-t border-white/10 flex items-center gap-2 sm:gap-3"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'hi'
                ? 'छात्रवृत्ति नीति के बारे में प्रश्न पूछें...'
                : language === 'pa'
                ? 'ਸਕਾਲਰਸ਼ਿਪ ਨੀਤੀ ਬਾਰੇ ਕੋਈ ਸਵਾਲ ਪੁੱਛੋ...'
                : 'Ask policy question (e.g. CGPA retention, sports slabs)...'
            }
            className="flex-1 bg-[#181A22] border border-white/10 rounded-xl px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] transition-colors"
          />

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={loading}
            icon={Send}
            className="px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold shrink-0"
          >
            <span className="hidden sm:inline">Ask AI</span>
          </Button>
        </form>
      </div>

      {/* Grounding Disclaimer */}
      <p className="text-[11px] text-neutral-500 text-center mt-2">
        Responses are strictly grounded in official LPU policy documents. No fabricated rules or unverified claims.
      </p>
    </div>
  );
};
