import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Send, Bot, User, Copy, ThumbsUp, ThumbsDown, RotateCcw, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

const SUGGESTED_QUESTIONS = [
  'Hi, what can you do?',
  'Find a laptop under ₹60,000 for programming',
  'How do I reset my password?',
  'How do grocery comparisons work?',
];

export const AiAssistantPage = () => {
  const { isAuthenticated } = useAuth();
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am GL-Mitra, your personal shopping and customer care assistant for PriceTrack. Ask me anything about products, price history, groceries, or platform support.',
      products: [],
      timestamp: new Date().toISOString(),
    },
  ]);

  const { data: conversations, refetch: refetchConvs } = useQuery({
    queryKey: ['aiConversations'],
    queryFn: async () => (await api.get('/ai/conversations')).data.data.conversations,
    enabled: isAuthenticated,
  });

  const feedbackMutation = useMutation({
    mutationFn: ({ messageId, feedback }) =>
      api.post('/ai/feedback', { conversationId, messageId, feedback }),
    onSuccess: () => addToast('Feedback recorded. Thank you!', 'success'),
  });

  const startNewChat = () => {
    setConversationId(null);
    setMessages([
      {
        role: 'assistant',
        text: 'Started a new conversation. How can GL-Mitra help you today?',
        products: [],
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const sendMessage = async (text) => {
    const query = text.trim();
    if (!query || loading) return;

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: query, timestamp: new Date().toISOString() },
    ]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: query,
        conversationId,
      });
      const data = res.data.data;
      if (data.conversationId) setConversationId(data.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          _id: data.messageId,
          role: 'assistant',
          text: data.reply,
          products: data.products || [],
          timestamp: new Date().toISOString(),
        },
      ]);
      if (isAuthenticated) refetchConvs();
    } catch (_err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'GL-Mitra could not reach the server. Please try again.',
          products: [],
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            GL-Mitra
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your Personal Shopping & Customer Care Assistant (English, Hindi, Telugu)
          </p>
        </div>
        <button
          onClick={startNewChat}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" /> New Conversation
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {isAuthenticated && (
          <aside className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 h-fit">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Conversation History
            </h2>
            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {(conversations || []).map((c) => (
                <div key={c._id} className="flex items-center justify-between gap-1">
                  <button
                    onClick={() => {
                      setConversationId(c._id);
                      setMessages(c.messages || []);
                    }}
                    className={`flex-1 text-left truncate px-2.5 py-1.5 rounded text-xs font-medium ${
                      conversationId === c._id
                        ? 'bg-slate-900 text-white dark:bg-emerald-600'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {c.title}
                  </button>
                  <button
                    onClick={async () => {
                      await api.delete(`/ai/conversations/${c._id}`);
                      if (conversationId === c._id) startNewChat();
                      refetchConvs();
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </aside>
        )}

        <div className={isAuthenticated ? 'lg:col-span-3' : 'lg:col-span-4'}>
          <div className="flex flex-wrap gap-2 mb-3">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:border-emerald-600"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[520px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="h-8 w-8 rounded-md bg-slate-900 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-lg p-3.5 text-sm whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-slate-900 text-white dark:bg-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div>{msg.text}</div>

                    {msg.products && msg.products.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {msg.products.map((p) => (
                          <Link
                            key={p._id}
                            to={`/products/${p._id}`}
                            className="block rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 hover:border-emerald-600"
                          >
                            <div className="font-semibold text-xs text-slate-900 dark:text-white">
                              {p.name}
                            </div>
                            <div className="text-xs text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">
                              {formatPrice(p.currentBestPrice, p.currency)}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {msg.role === 'assistant' && (
                      <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-700 flex items-center gap-3 text-[11px] text-slate-500">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(msg.text);
                            addToast('Response copied.', 'info');
                          }}
                          className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                        {msg._id && conversationId && (
                          <>
                            <button
                              onClick={() =>
                                feedbackMutation.mutate({ messageId: msg._id, feedback: 'helpful' })
                              }
                              className="inline-flex items-center gap-1 hover:text-emerald-600"
                            >
                              <ThumbsUp className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() =>
                                feedbackMutation.mutate({ messageId: msg._id, feedback: 'not_helpful' })
                              }
                              className="inline-flex items-center gap-1 hover:text-rose-600"
                            >
                              <ThumbsDown className="h-3 w-3" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="h-8 w-8 rounded-md bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <RotateCcw className="h-3.5 w-3.5 animate-spin" /> GL-Mitra is thinking...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="border-t border-slate-200 dark:border-slate-800 p-3 flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask GL-Mitra in English, Hindi, or Telugu..."
                className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Send className="h-4 w-4" /> Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
