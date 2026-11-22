import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User,
  Brain,
  Sparkles,
  Calendar,
  Globe,
  Share2,
  Plus,
  Trash2,
  Clock,
  Star,
  ArrowLeft,
  CheckCircle,
  Copy
} from 'lucide-react';
import { contactService } from '../services/contactService';
import { memoryService } from '../services/memoryService';
import { Contact, ContactMemory } from '../types';
import { MemoryModal } from '../components/MemoryModal';
import { ContactModal } from '../components/ContactModal';

export const ContactDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [contact, setContact] = useState<Contact | null>(null);
  const [memories, setMemories] = useState<ContactMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMemoryModalOpen, setIsMemoryModalOpen] = useState(false);
  const [isEditContactModalOpen, setIsEditContactModalOpen] = useState(false);

  const loadData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const contactData = await contactService.get(Number(id));
      setContact(contactData);
      const memoryData = await memoryService.listForContact(Number(id));
      setMemories(memoryData);
    } catch (err) {
      console.error('Failed to load contact details', err);
      navigate('/contacts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleDeleteMemory = async (memId: number) => {
    if (window.confirm('Delete this memory and its pgvector embeddings?')) {
      try {
        await memoryService.delete(memId);
        loadData();
      } catch (err) {
        alert('Failed to delete memory');
      }
    }
  };

  if (loading || !contact) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-lavender-200 border-t-lavender-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/contacts')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Contacts</span>
      </button>

      {/* Profile Overview Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)] flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-lavender-600 to-lavender-400 text-white flex items-center justify-center font-bold text-2xl shadow-lg shadow-lavender-200">
            {contact.first_name[0]}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{contact.full_name}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-lavender-50 text-lavender-700 text-xs font-semibold border border-lavender-100">
                {contact.relationship_type}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Birthday: <strong>{contact.birth_date}</strong> • Timezone: <strong>{contact.timezone}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsEditContactModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition"
          >
            Edit Profile
          </button>
          <button
            onClick={() => navigate('/generator', { state: { contactId: contact.id } })}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-md shadow-lavender-200 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Birthday Wish</span>
          </button>
        </div>
      </div>

      {/* Grid: Details & Memories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Contact Configuration */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)] space-y-4">
          <h3 className="font-bold text-sm text-slate-900 pb-3 border-b border-slate-50">
            Delivery Configuration
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block mb-0.5">Preferred Platform</span>
              <span className="font-semibold text-slate-800 capitalize flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-lavender-500" />
                {contact.preferred_platform}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Recipient ID</span>
              <span className="font-mono text-slate-800 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100 block">
                {contact.recipient_identifier}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Delivery Time</span>
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                12:00 AM Midnight in {contact.timezone}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Default AI Tone</span>
              <span className="font-semibold text-slate-800 capitalize">
                {contact.preferred_tone}
              </span>
            </div>
            {contact.custom_notes && (
              <div>
                <span className="text-slate-400 block mb-0.5">Personal Notes</span>
                <p className="text-slate-600 italic bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                  "{contact.custom_notes}"
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Personal Memory Bank */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-50">
            <div>
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-lavender-600" />
                <h3 className="font-bold text-sm text-slate-900">Personal Memory Bank</h3>
                <span className="px-2 py-0.5 rounded-full bg-lavender-50 text-lavender-700 text-[11px] font-semibold">
                  {memories.length} facts
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Vectorized memories retrieved during AI birthday wish generation
              </p>
            </div>
            <button
              onClick={() => setIsMemoryModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-lavender-700 bg-lavender-50 hover:bg-lavender-100 rounded-xl transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Memory</span>
            </button>
          </div>

          <div className="space-y-3.5 mt-4">
            {memories.length > 0 ? (
              memories.map((mem) => (
                <div
                  key={mem.id}
                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-100 hover:bg-slate-50 transition"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold text-[10px] uppercase">
                          {mem.category.replace('_', ' ')}
                        </span>
                        {mem.emotional_tone && (
                          <span className="text-[11px] font-medium text-slate-400 capitalize">
                            • {mem.emotional_tone}
                          </span>
                        )}
                        <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                          pgvector indexed ({mem.chunks_count || 1} chunk)
                        </span>
                      </div>
                      {mem.title && (
                        <h4 className="text-xs font-bold text-slate-800 mb-1">{mem.title}</h4>
                      )}
                      <p className="text-xs text-slate-600 leading-relaxed">{mem.content}</p>
                    </div>

                    <div className="flex items-center gap-2 pl-3">
                      <div className="flex items-center text-amber-400">
                        {Array.from({ length: mem.importance_score }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-current" />
                        ))}
                      </div>
                      <button
                        onClick={() => handleDeleteMemory(mem.id)}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center">
                <Brain className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-600">No personal memories added yet</p>
                <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                  Add shared memories, inside jokes, hobbies, or events to empower the AI to generate heartfelt, accurate wishes.
                </p>
                <button
                  onClick={() => setIsMemoryModalOpen(true)}
                  className="mt-3 px-3.5 py-1.5 text-xs font-semibold text-lavender-700 bg-lavender-50 hover:bg-lavender-100 rounded-xl transition"
                >
                  Add First Memory
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <MemoryModal
        isOpen={isMemoryModalOpen}
        onClose={() => setIsMemoryModalOpen(false)}
        onSaved={loadData}
        contactId={contact.id}
        contactName={contact.full_name}
      />

      <ContactModal
        isOpen={isEditContactModalOpen}
        onClose={() => setIsEditContactModalOpen(false)}
        onSaved={loadData}
        initialContact={contact}
      />
    </div>
  );
};

