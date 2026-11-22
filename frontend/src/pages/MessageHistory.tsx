import React, { useState, useEffect } from 'react';
import {
  History,
  CheckCircle,
  XCircle,
  Copy,
  Check,
  RefreshCw,
  Clock,
  Sparkles,
  Share2
} from 'lucide-react';
import { messageService } from '../services/messageService';
import { BirthdayMessage } from '../types';

export const MessageHistory: React.FC = () => {
  const [messages, setMessages] = useState<BirthdayMessage[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await messageService.getHistory();
      setMessages(data);
    } catch (err) {
      console.error('Failed to load message history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleCopy = (id: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRetry = async (id: number) => {
    setRetryingId(id);
    try {
      await messageService.sendNow(id);
      loadHistory();
    } catch {
      alert('Retry delivery failed. Check platform credentials.');
    } finally {
      setRetryingId(null);
    }
  };

  const filtered = messages.filter((m) => {
    if (filter === 'all') return true;
    return m.status === filter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Message History & Logs</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              {messages.length} Total
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Complete audit trail of delivered, scheduled, failed, and manually copied birthday greetings.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200 shadow-sm text-xs">
          {['all', 'sent', 'scheduled', 'failed', 'manually_copied'].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-xl font-semibold capitalize transition ${
                filter === st
                  ? 'bg-lavender-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* History Cards */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-lavender-200 border-t-lavender-600 rounded-full animate-spin" />
        </div>
      ) : filtered.length > 0 ? (
        <div className="space-y-3.5">
          {filtered.map((msg) => (
            <div
              key={msg.id}
              className="bg-white rounded-3xl p-5 border border-slate-100 shadow-[0_2px_12px_rgba(171,111,204,0.04)] flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="space-y-2 max-w-3xl">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900">{msg.contact_name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                    {msg.platform}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      msg.status === 'sent'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : msg.status === 'failed'
                        ? 'bg-rose-50 text-rose-700 border border-rose-100'
                        : msg.status === 'scheduled'
                        ? 'bg-amber-50 text-amber-700 border border-amber-100'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {msg.status.replace('_', ' ')}
                  </span>
                </div>

                <p className="text-xs text-slate-700 bg-slate-50/80 p-3 rounded-xl border border-slate-100 leading-relaxed font-sans">
                  "{msg.content}"
                </p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span>Birthday: <strong>{msg.scheduled_for_date}</strong></span>
                  <span>Recipient: <strong className="font-mono">{msg.recipient}</strong></span>
                  <span>Last updated: {new Date(msg.updated_at).toLocaleString()}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => handleCopy(msg.id, msg.content)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                </button>

                {msg.status === 'failed' && (
                  <button
                    onClick={() => handleRetry(msg.id)}
                    disabled={retryingId === msg.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${retryingId === msg.id ? 'animate-spin' : ''}`} />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm max-w-md mx-auto">
          <History className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No message records found</h3>
          <p className="text-xs text-slate-400 mt-1">
            Sent, scheduled, and failed birthday messages will appear here.
          </p>
        </div>
      )}
    </div>
  );
};

