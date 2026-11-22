import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Plus,
  Sparkles,
  Brain,
  Edit2,
  Trash2,
  Gift,
  CheckCircle2,
  XCircle,
  ExternalLink
} from 'lucide-react';
import { contactService } from '../services/contactService';
import { Contact } from '../types';
import { ContactModal } from '../components/ContactModal';
import { MemoryModal } from '../components/MemoryModal';

export const Contacts: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [activeMemoryContact, setActiveMemoryContact] = useState<Contact | null>(null);

  const navigate = useNavigate();

  const loadContacts = async () => {
    try {
      setLoading(true);
      const data = await contactService.list(search || undefined);
      setContacts(data);
    } catch (err) {
      console.error('Failed to load contacts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadContacts();
    }, 250);
    return () => clearTimeout(timeout);
  }, [search]);

  const handleDelete = async (id: number, name: string) => {
    if (window.confirm(`Are you sure you want to delete ${name}? All personal memories and scheduled wishes will be removed.`)) {
      try {
        await contactService.delete(id);
        loadContacts();
      } catch (err) {
        alert('Failed to delete contact');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Contact Directory</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage friends, family, and colleagues with personalized memory banks.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingContact(null);
            setIsContactModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-md shadow-lavender-200 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Contact</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contacts by name or relationship..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
        />
      </div>

      {/* Contacts Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-lavender-200 border-t-lavender-600 rounded-full animate-spin" />
        </div>
      ) : contacts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {contacts.map((contact) => (
            <div
              key={contact.id}
              className="bg-white rounded-3xl p-5 border border-slate-100 shadow-[0_2px_14px_rgba(171,111,204,0.04)] hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Header card */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-lavender-200 to-lavender-100 text-lavender-800 flex items-center justify-center font-bold text-sm uppercase">
                      {contact.first_name[0]}
                    </div>
                    <div>
                      <h3
                        onClick={() => navigate(`/contacts/${contact.id}`)}
                        className="font-bold text-slate-900 hover:text-lavender-700 transition cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{contact.full_name}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-300 opacity-0 group-hover:opacity-100 transition" />
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {contact.relationship_type}
                        </span>
                        <span className="text-[11px] text-slate-400 capitalize">
                          via {contact.preferred_platform}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      contact.is_birthday_today
                        ? 'bg-purple-100 text-purple-700 font-bold animate-pulse'
                        : 'bg-lavender-50 text-lavender-700'
                    }`}
                  >
                    {contact.is_birthday_today ? '🎉 Today!' : `In ${contact.days_until_birthday}d`}
                  </span>
                </div>

                {/* Info Items */}
                <div className="mt-4 pt-3 border-t border-slate-50 space-y-2 text-xs text-slate-500">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Birthday:</span>
                    <span className="font-semibold text-slate-700">{contact.birth_date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Timezone:</span>
                    <span className="text-slate-700 font-medium">{contact.timezone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Recipient ID:</span>
                    <span className="text-slate-700 font-mono text-[11px] truncate max-w-[150px]">
                      {contact.recipient_identifier}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Memories Stored:</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-lavender-700 bg-lavender-50 px-2 py-0.5 rounded-md text-[11px]">
                      <Brain className="w-3 h-3 text-lavender-500" />
                      {contact.memories_count || 0} facts
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Auto 12 AM Send:</span>
                    <span className="flex items-center gap-1 font-medium text-slate-700">
                      {contact.auto_send_enabled ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5 text-slate-300" />
                          <span>Paused</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-5 pt-3 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setActiveMemoryContact(contact)}
                    title="Add Personal Memory"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-lavender-600 hover:bg-lavender-50 transition"
                  >
                    <Brain className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigate('/generator', { state: { contactId: contact.id } })}
                    title="Generate AI Birthday Wish"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-lavender-600 hover:bg-lavender-50 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setEditingContact(contact);
                      setIsContactModalOpen(true);
                    }}
                    title="Edit Contact"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(contact.id, contact.full_name)}
                    title="Delete Contact"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => navigate(`/contacts/${contact.id}`)}
                  className="text-xs font-semibold text-lavender-600 hover:text-lavender-700 flex items-center gap-1"
                >
                  <span>Profile</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm max-w-md mx-auto">
          <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No contacts found</h3>
          <p className="text-xs text-slate-400 mt-1">
            {search ? 'Try adjusting your search criteria.' : 'Start by adding your first friend, colleague, or family member.'}
          </p>
          <button
            onClick={() => {
              setEditingContact(null);
              setIsContactModalOpen(true);
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-sm transition"
          >
            Add Contact
          </button>
        </div>
      )}

      {/* Modals */}
      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => {
          setIsContactModalOpen(false);
          setEditingContact(null);
        }}
        onSaved={loadContacts}
        initialContact={editingContact}
      />

      {activeMemoryContact && (
        <MemoryModal
          isOpen={!!activeMemoryContact}
          onClose={() => setActiveMemoryContact(null)}
          onSaved={loadContacts}
          contactId={activeMemoryContact.id}
          contactName={activeMemoryContact.full_name}
        />
      )}
    </div>
  );
};

