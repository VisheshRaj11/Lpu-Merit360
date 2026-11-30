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
  RefreshCw,
  HelpCircle
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const ChatbotPanel = () => {
  const toast = useToast();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I am your LPU Merit360 Policy AI assistant. Ask me questions about admission slabs, scholarship retention CGPA, sports quotas, or DigiLocker verification in English, Hindi, or Punjabi.",
      citations: ['LPU Admission & Scholarship Guidelines 2026, §1.1'],
    }
  ]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (messageText = null) => {
    const textToSend = messageText || input;
    if (!textToSend.trim()) return;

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
    }
  };

  const handleQuickPrompt = (promptText) => {
    handleSend(promptText);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 flex flex-col gap-6 h-[82vh]">
      {/* Header with Language Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Grounded Policy RAG</span>
            <span className="text-neutral-500">·</span>
            <Badge variant="verified" size="sm">Strict Citations Only</Badge>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-neutral-100 mt-1">
            Multilingual Admission Policy Assistant
          </h1>
        </div>

        {/* Language switcher pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-full bg-[#181A22] border border-white/10 text-xs">
          <button
            onClick={() => setLanguage('en')}
            className={`px-3 py-1 rounded-full transition-all ${
              language === 'en' ? 'bg-[#FF5722] text-white font-semibold shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            English
          </button>
          <button
            onClick={() => setLanguage('hi')}
            className={`px-3 py-1 rounded-full transition-all ${
              language === 'hi' ? 'bg-[#FF5722] text-white font-semibold shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            हिन्दी
          </button>
          <button
            onClick={() => setLanguage('pa')}
            className={`px-3 py-1 rounded-full transition-all ${
              language === 'pa' ? 'bg-[#FF5722] text-white font-semibold shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            ਪੰਜਾਬੀ
          </button>
        </div>
      </div>

      {/* Chat Messages Body */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#FF5722] text-white rounded-br-none'
                  : 'bg-[#181A22] border border-white/10 text-neutral-200 rounded-bl-none shadow-lg'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>

              {/* Citations if assistant message */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap gap-1.5 text-[11px] text-neutral-400">
                  <span className="font-semibold text-neutral-300">Grounding Source:</span>
                  {msg.citations.map((cite, cIdx) => (
                    <span key={cIdx} className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-emerald-400">
                      {cite}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-neutral-400 p-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF5722]" />
            <span>Consulting official policy index and formulating response...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Inquiries */}
      <div className="flex flex-wrap gap-2 shrink-0">
        <button
          onClick={() => handleQuickPrompt("Does state sports representation qualify for Tier-1 waiver in B.Tech?")}
          className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 transition-colors"
        >
          Sports quota waiver?
        </button>
        <button
          onClick={() => handleQuickPrompt("What CGPA is required to retain my scholarship in 2nd year?")}
          className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 transition-colors"
        >
          CGPA retention criteria?
        </button>
        <button
          onClick={() => handleQuickPrompt("Can Class 12 board marks be stacked with LPUNEST score?")}
          className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 transition-colors"
        >
          Stacking board marks?
        </button>
      </div>

      {/* Input box */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleSend(); }}
        className="flex items-center gap-3 shrink-0 pt-2 border-t border-white/10"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask policy question in ${language === 'hi' ? 'Hindi' : language === 'pa' ? 'Punjabi' : 'English'}...`}
          className="flex-1 bg-[#181A22] border border-white/10 rounded-xl px-4 py-3 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722]"
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={loading}
          icon={Send}
        >
          Ask AI
        </Button>
      </form>
    </div>
  );
};
