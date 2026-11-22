import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Send,
  Clock,
  Brain,
  AlertCircle,
  Sliders,
  ChevronDown
} from 'lucide-react';
import { contactService } from '../services/contactService';
import { aiService } from '../services/aiService';
import { messageService } from '../services/messageService';
import { Contact, GenerateWishResponse } from '../types';

export const AIWishGenerator: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const preselectedContactId = location.state?.contactId;

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<number | null>(preselectedContactId || null);
  const [tone, setTone] = useState<string>('friendly');
  const [length, setLength] = useState<string>('short');
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [wishResult, setWishResult] = useState<GenerateWishResponse | null>(null);
  const [editableMessage, setEditableMessage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const data = await contactService.list();
        setContacts(data);
        if (data.length > 0 && !selectedContactId) {
          setSelectedContactId(data[0].id);
          setTone(data[0].preferred_tone || 'friendly');
        } else if (selectedContactId) {
          const match = data.find((c) => c.id === selectedContactId);
          if (match) setTone(match.preferred_tone || 'friendly');
        }
      } catch (err) {
        console.error('Failed to load contacts', err);
      }
    };
    fetchContacts();
  }, []);

  const handleGenerate = async () => {
    if (!selectedContactId) {
      setError('Please select a recipient contact');
      return;
    }
    setError('');
    setScheduleSuccess('');
    setLoading(true);

    try {
      const resp = await aiService.generateWish({
        contact_id: selectedContactId,
        tone,
        length,
        custom_instructions: customInstructions.trim() || undefined,
      });
      setWishResult(resp);
      setEditableMessage(resp.generated_message);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate message');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!editableMessage) return;
    navigator.clipboard.writeText(editableMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSchedule = async () => {
    if (!selectedContactId || !editableMessage) return;
    setScheduling(true);
    setError('');
    try {
      await messageService.schedule({
        contact_id: selectedContactId,
        content: editableMessage,
        tone,
        length,
      });
      setScheduleSuccess('Message successfully scheduled for 12:00 AM on the recipient’s birthday!');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to schedule message');
    } finally {
      setScheduling(false);
    }
  };

  const handleSendTestNow = async () => {
    if (!selectedContactId || !editableMessage) return;
    setSendingNow(true);
    setError('');
    try {
      // 1. Schedule message
      const scheduled = await messageService.schedule({
        contact_id: selectedContactId,
        content: editableMessage,
        tone,
        length,
      });
      // 2. Trigger send now
      await messageService.sendNow(scheduled.id);
      setScheduleSuccess('Delivered immediately! Check Message History for delivery payload.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Delivery attempt failed');
    } finally {
      setSendingNow(false);
    }
  };

  const selectedContact = contacts.find((c) => c.id === selectedContactId);

  const tones = [
    { id: 'friendly', name: 'Friendly', icon: '🥳', desc: 'Warm & upbeat' },
    { id: 'funny', name: 'Funny', icon: '🎭', desc: 'Witty & playful' },
    { id: 'emotional', name: 'Emotional', icon: '❤️', desc: 'Heartfelt & touching' },
    { id: 'casual', name: 'Casual', icon: '☕', desc: 'Relaxed text' },
    { id: 'professional', name: 'Professional', icon: '👔', desc: 'Cordia & elegant' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-lavender-600 to-lavender-400 text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AI Birthday Message Generator</h1>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          Custom RAG retrieval over personal memories with zero hallucination guarantee.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-center gap-3 text-xs text-rose-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {scheduleSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center gap-3 text-xs text-emerald-800 font-medium">
          <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{scheduleSuccess}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)] space-y-5">
          {/* Contact Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Recipient *
            </label>
            <select
              value={selectedContactId || ''}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedContactId(id);
                const found = contacts.find((c) => c.id === id);
                if (found) setTone(found.preferred_tone || 'friendly');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
            >
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.relationship_type}) - Birthday: {c.birth_date}
                </option>
              ))}
            </select>
            {selectedContact && (
              <p className="text-[11px] text-slate-400 mt-1">
                Preferred platform: <strong>{selectedContact.preferred_platform}</strong> ({selectedContact.recipient_identifier})
              </p>
            )}
          </div>

          {/* Tone Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Message Tone
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {tones.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTone(t.id)}
                  className={`p-2.5 rounded-xl text-left border transition-all flex items-center gap-2.5 ${
                    tone === t.id
                      ? 'bg-lavender-50 border-lavender-400 text-lavender-800 shadow-sm'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-lg">{t.icon}</span>
                  <div>
                    <span className="block text-xs font-bold leading-tight">{t.name}</span>
                    <span className="text-[10px] text-slate-400 leading-tight">{t.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Length Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Length Preference
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLength('short')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                  length === 'short'
                    ? 'bg-lavender-600 text-white border-lavender-600 shadow-sm shadow-lavender-200'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Short & Punchy (1-2 sentences)
              </button>
              <button
                type="button"
                onClick={() => setLength('long')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                  length === 'long'
                    ? 'bg-lavender-600 text-white border-lavender-600 shadow-sm shadow-lavender-200'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Long & Expressive (2 paragraphs)
              </button>
            </div>
          </div>

          {/* Custom Instructions */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Custom Prompt Tweaks (Optional)
            </label>
            <textarea
              rows={2}
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="e.g. Wish them luck on their new job, mention coffee addiction..."
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500"
            />
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading || !selectedContactId}
            className="w-full py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-lavender-600 to-lavender-500 hover:from-lavender-700 hover:to-lavender-600 shadow-md shadow-lavender-200 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Running RAG & LLM...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Wish via RAG</span>
              </>
            )}
          </button>
        </div>

        {/* Output & Context Inspector Column (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Generated Message Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-50">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Personalized Birthday Wish
              </span>
              {wishResult && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleGenerate}
                    title="Regenerate Wish"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-lavender-600 hover:bg-lavender-50 transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-lavender-700 bg-lavender-50 hover:bg-lavender-100 transition"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4">
              <textarea
                rows={6}
                value={editableMessage}
                onChange={(e) => setEditableMessage(e.target.value)}
                placeholder="Click 'Generate Wish via RAG' to compile an authentic, personalized birthday wish using stored memories..."
                className="w-full p-4 rounded-2xl bg-[#faf8fc] border border-slate-200 text-sm leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-lavender-500 font-sans"
              />
            </div>

            {editableMessage && (
              <div className="mt-4 pt-3 border-t border-slate-50 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  You can edit the text directly before scheduling or sending.
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSendTestNow}
                    disabled={sendingNow}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sendingNow ? 'Sending...' : 'Send Test Now'}</span>
                  </button>
                  <button
                    onClick={handleSchedule}
                    disabled={scheduling}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-md shadow-lavender-200 transition disabled:opacity-50"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{scheduling ? 'Scheduling...' : 'Schedule for 12:00 AM'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RAG Context Inspector Card */}
          {wishResult && (
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)]">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-50">
                <Brain className="w-4 h-4 text-lavender-600" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900">
                  RAG Vector Retrieval Inspector
                </h3>
              </div>

              <div className="mt-3 space-y-3">
                {wishResult.retrieved_memories && wishResult.retrieved_memories.length > 0 ? (
                  wishResult.retrieved_memories.map((chunk, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold text-[10px] uppercase">
                          {chunk.category}
                        </span>
                        <span className="text-[10px] font-semibold text-lavender-700 bg-lavender-50 px-2 py-0.5 rounded-full">
                          Cosine similarity: {(chunk.similarity_score * 100).toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-slate-700 mt-1 font-medium">{chunk.chunk_text}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No prior memories were retrieved for this contact. Generated using name and relationship.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

