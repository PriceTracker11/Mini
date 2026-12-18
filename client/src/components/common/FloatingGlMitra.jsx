import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, X, Send, Bot } from 'lucide-react';
import api from '../../services/api';

export const FloatingGlMitra = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I am GL-Mitra. Ask me about products, prices, or PriceTrack support.',
    },
  ]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.post('/ai/chat', { message: text });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.data.data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Unable to connect right now. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-80 sm:w-96 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl flex flex-col h-96">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-emerald-700 text-white rounded-t-lg">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Bot className="h-4 w-4" />
              GL-Mitra
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/ai-assistant"
                onClick={() => setOpen(false)}
                className="text-[11px] underline text-slate-200"
              >
                Full View
              </Link>
              <button onClick={() => setOpen(false)} aria-label="Close GL-Mitra">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-md whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 ml-8'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 mr-8'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && <div className="text-slate-400">GL-Mitra is typing...</div>}
          </div>

          <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex gap-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask GL-Mitra..."
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
            />
            <button type="submit" className="rounded-md bg-slate-900 dark:bg-emerald-600 px-3 py-1.5 text-white">
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg hover:bg-slate-800 dark:hover:bg-emerald-500"
        >
          <MessageSquare className="h-4 w-4" />
          GL-Mitra
        </button>
      )}
    </div>
  );
};
