import React, { useState, useEffect } from 'react';
import { Brain, Plus, Search, Filter, Trash2, Star, Sparkles, User } from 'lucide-react';
import { contactService } from '../services/contactService';
import { memoryService } from '../services/memoryService';
import { Contact, ContactMemory } from '../types';
import { MemoryModal } from '../components/MemoryModal';

export const MemoryBank: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<number | 'all'>('all');
  const [memories, setMemories] = useState<(ContactMemory & { contact_name?: string })[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const contactList = await contactService.list();
      setContacts(contactList);

      let allMems: (ContactMemory & { contact_name?: string })[] = [];
      for (const c of contactList) {
        try {
          const cMems = await memoryService.listForContact(c.id);
          const mapped = cMems.map((m) => ({ ...m, contact_name: c.full_name }));
          allMems = [...allMems, ...mapped];
        } catch {}
      }
      setMemories(allMems);
    } catch (err) {
      console.error('Failed to load memory bank', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this memory record and its vector embeddings?')) {
      try {
        await memoryService.delete(id);
        loadAll();
      } catch {
        alert('Failed to delete memory');
      }
    }
  };

  const filteredMemories = memories.filter((m) => {
    const matchContact = selectedContactId === 'all' || m.contact_id === selectedContactId;
    const matchCat = selectedCategory === 'all' || m.category === selectedCategory;
    return matchContact && matchCat;
  });

  const activeContactObj = contacts.find((c) => c.id === selectedContactId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Personal Memory Bank</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-lavender-100 text-lavender-700 text-xs font-semibold">
              pgvector RAG
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Store hobbies, personal milestones, shared events, and preferences for AI retrieval.
          </p>
        </div>
        <button
          onClick={() => {
            if (contacts.length === 0) {
              alert('Please add a contact first before adding memories.');
              return;
            }
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-md shadow-lavender-200 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Memory</span>
        </button>
      </div>

      {/* RAG Tech Explanation Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-lavender-50 via-purple-50 to-white border border-lavender-100 text-xs text-slate-700 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-lavender-600 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-900 font-bold">How WishSync RAG Pipeline Works:</strong> Every memory added is passed to the chunker, converted into a 1536-dimensional embedding, and stored with pgvector. When generating a birthday wish, the system computes cosine similarities against the recipient's personal bank, injecting authentic facts while strictly preventing cross-contact leakage.
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
          <User className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedContactId}
            onChange={(e) => setSelectedContactId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="bg-transparent focus:outline-none font-medium text-slate-700"
          >
            <option value="all">All Contacts ({memories.length} facts)</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-transparent focus:outline-none font-medium text-slate-700"
          >
            <option value="all">All Categories</option>
            <option value="shared_memory">Shared Memories</option>
            <option value="hobby">Hobbies & Interests</option>
            <option value="event">Important Events</option>
            <option value="preference">Preferences</option>
          </select>
        </div>
      </div>

      {/* Memory Cards Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-lavender-200 border-t-lavender-600 rounded-full animate-spin" />
        </div>
      ) : filteredMemories.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMemories.map((mem) => (
            <div
              key={mem.id}
              className="bg-white rounded-3xl p-5 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-md bg-lavender-50 text-lavender-700 text-[10px] font-bold uppercase tracking-wider">
                    {mem.category.replace('_', ' ')}
                  </span>
                  <div className="flex items-center text-amber-400">
                    {Array.from({ length: mem.importance_score }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-current" />
                    ))}
                  </div>
                </div>

                <div className="mb-2">
                  <span className="text-[11px] font-semibold text-slate-400">
                    Recipient: <strong className="text-slate-800">{mem.contact_name}</strong>
                  </span>
                  {mem.title && (
                    <h3 className="font-bold text-sm text-slate-900 mt-0.5">{mem.title}</h3>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/60 p-3 rounded-xl border border-slate-100/60">
                  {mem.content}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between text-[11px] text-slate-400">
                <span className="text-emerald-600 font-medium">pgvector active</span>
                <button
                  onClick={() => handleDelete(mem.id)}
                  title="Delete Memory"
                  className="p-1 rounded-md text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm max-w-md mx-auto">
          <Brain className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No memories found</h3>
          <p className="text-xs text-slate-400 mt-1">
            Store personal memories and interests for your contacts to unlock personalized AI wishes.
          </p>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && contacts.length > 0 && (
        <MemoryModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSaved={loadAll}
          contactId={selectedContactId === 'all' ? contacts[0].id : selectedContactId}
          contactName={
            selectedContactId === 'all'
              ? contacts[0].full_name
              : activeContactObj?.full_name || 'Contact'
          }
        />
      )}
    </div>
  );
};

