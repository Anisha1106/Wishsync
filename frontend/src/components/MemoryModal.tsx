import React, { useState } from 'react';
import { X, Brain, AlertCircle, Sparkles, Star } from 'lucide-react';
import { memoryService } from '../services/memoryService';

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  contactId: number;
  contactName: string;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  contactId,
  contactName
}) => {
  const [category, setCategory] = useState('shared_memory');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [emotionalTone, setEmotionalTone] = useState('nostalgic');
  const [importanceScore, setImportanceScore] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await memoryService.add(contactId, {
        category,
        title: title.trim() || undefined,
        content: content.trim(),
        emotional_tone: emotionalTone,
        importance_score: importanceScore
      });
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to add memory');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-lavender-100 text-lavender-700 flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Add Personal Memory</h3>
              <p className="text-xs text-slate-500">For {contactName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-100 flex items-center gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 p-3 rounded-xl bg-lavender-50 border border-lavender-100 text-xs text-lavender-800 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-lavender-600 flex-shrink-0 mt-0.5" />
          <span>
            Memories are parsed into chunks and vectorized into 1536-dimensional embeddings in PostgreSQL via <strong>pgvector</strong> for semantic RAG retrieval.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
              >
                <option value="shared_memory">Shared Memory</option>
                <option value="hobby">Hobby / Interest</option>
                <option value="event">Important Event</option>
                <option value="preference">Personal Preference</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Emotional Tone</label>
              <select
                value={emotionalTone}
                onChange={(e) => setEmotionalTone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
              >
                <option value="nostalgic">Nostalgic</option>
                <option value="funny">Funny</option>
                <option value="emotional">Deep / Emotional</option>
                <option value="cheerful">Cheerful / Upbeat</option>
                <option value="inspirational">Inspirational</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title / Summary (Optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Hiking in the Alps, Favorite coffee order"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Memory Content *
            </label>
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe the shared experience, inside joke, favorite activity, or memorable moment in detail..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Importance Score ({importanceScore}/5)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setImportanceScore(score)}
                  className={`p-1.5 rounded-lg border transition ${
                    score <= importanceScore
                      ? 'bg-amber-50 border-amber-300 text-amber-500'
                      : 'border-slate-200 text-slate-300'
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-md shadow-lavender-200 transition disabled:opacity-50"
            >
              {loading ? 'Embedding & Saving...' : 'Save & Vectorize'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

