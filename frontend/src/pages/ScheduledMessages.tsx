import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Send,
  XCircle,
  Sparkles,
  Calendar,
  Share2,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { messageService } from '../services/messageService';
import { BirthdayMessage } from '../types';

export const ScheduledMessages: React.FC = () => {
  const [messages, setMessages] = useState<BirthdayMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadScheduled = async () => {
    try {
      setLoading(true);
      const data = await messageService.getScheduled();
      setMessages(data);
    } catch (err) {
      console.error('Failed to load scheduled messages', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScheduled();
  }, []);

  const handleSendNow = async (id: number) => {
    setError('');
    setActionMessage('');
    try {
      await messageService.sendNow(id);
      setActionMessage('Message sent successfully!');
      loadScheduled();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to send message now');
    }
  };

  const handleCancel = async (id: number) => {
    if (window.confirm('Cancel this scheduled birthday wish?')) {
      try {
        await messageService.cancel(id);
        loadScheduled();
      } catch (err) {
        alert('Failed to cancel message');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Scheduled Birthday Wishes</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
              {messages.length} Pending
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Wishes pre-generated and queued for 12:00 AM delivery in each recipient's timezone.
          </p>
        </div>
      </div>

      {actionMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Messages List */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-lavender-200 border-t-lavender-600 rounded-full animate-spin" />
        </div>
      ) : messages.length > 0 ? (
        <div className="space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)] flex flex-col md:flex-row md:items-center md:justify-between gap-6"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900">{msg.contact_name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                    {msg.platform}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-lavender-50 text-lavender-700 text-[10px] font-semibold capitalize">
                    {msg.tone} tone
                  </span>
                  {msg.generated_by_ai && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-semibold">
                      <Sparkles className="w-3 h-3" />
                      RAG AI
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed font-sans">
                  "{msg.content}"
                </p>

                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1 font-medium text-slate-600">
                    <Calendar className="w-3.5 h-3.5 text-lavender-500" />
                    Delivery: {msg.scheduled_for_date} (12:00 AM)
                  </span>
                  <span>Recipient: <strong className="font-mono">{msg.recipient}</strong></span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => handleSendNow(msg.id)}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Now</span>
                </button>
                <button
                  onClick={() => handleCancel(msg.id)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                  title="Cancel Scheduled Wish"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm max-w-md mx-auto">
          <Clock className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No scheduled wishes</h3>
          <p className="text-xs text-slate-400 mt-1">
            Generate and schedule personalized birthday greetings using the AI Generator or contact profile.
          </p>
          <button
            onClick={() => navigate('/generator')}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-sm transition"
          >
            Generate Wish
          </button>
        </div>
      )}
    </div>
  );
};

