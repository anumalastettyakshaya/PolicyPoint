import React, { useState } from 'react';
import { X, Send, Bot, Sparkles } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { aiTrustAdapter } from '../../services/aiTrustServiceAdapter';

const SUGGESTED_QUESTIONS = [
  'Why was this plan recommended for me?',
  'What exclusions or waiting periods apply here?',
  'Explain the difference between HLV and Needs Approach.',
  'What changes if I add a dependant or home loan?',
];

export default function PlanChatbotDrawer({ isOpen, onClose }) {
  const { selectedProduct, calculationResult, explanationMode } = useJourney();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Ask any question about the official 14-plan catalogue, glossary terms, or your selected plan. I only answer from verified PolicyPlan data.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setSending(true);

    try {
      const response = await aiTrustAdapter.askPlanChatbot({
        message: trimmed,
        selectedProductId: selectedProduct?.productId || null,
        calculationContext: calculationResult || null,
        explanationMode,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: response.answer,
          citations: response.citations || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Chatbot API unavailable (${err.message}). Connect Member D's /api/ai/chat RAG service.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-brand-400" />
          <div>
            <h3 className="text-sm font-bold">PolicyPlan Grounded Assistant</h3>
            <p className="text-[11px] text-slate-300">
              {selectedProduct ? `Context: ${selectedProduct.productName}` : 'Context: Official Catalogue & Glossary'}
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="rounded p-1 hover:bg-slate-800">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-xl p-3 text-xs leading-relaxed ${
              m.role === 'user'
                ? 'ml-8 bg-brand-600 text-white'
                : 'mr-8 border border-slate-200 bg-slate-50 text-slate-800'
            }`}
          >
            <p>{m.text}</p>
            {Array.isArray(m.citations) && m.citations.length > 0 && (
              <p className="mt-1.5 border-t border-slate-200 pt-1 text-[10px] font-semibold text-slate-500">
                Sources: {m.citations.join(', ')}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-slate-100 bg-slate-50 p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:border-brand-300 hover:text-brand-700"
            >
              <Sparkles className="h-3 w-3 text-brand-500" />
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about terms, exclusions, or cover..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-brand-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded-lg bg-brand-600 px-3 py-2 text-white hover:bg-brand-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
