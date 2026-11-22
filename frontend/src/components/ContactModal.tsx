import React, { useState, useEffect } from 'react';
import { X, User, Calendar, Globe, Share2, Heart, MessageSquare, AlertCircle } from 'lucide-react';
import { Contact } from '../types';
import { contactService } from '../services/contactService';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialContact?: Contact | null;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  initialContact
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [preferredPlatform, setPreferredPlatform] = useState('telegram');
  const [recipientIdentifier, setRecipientIdentifier] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [relationshipType, setRelationshipType] = useState('Friend');
  const [preferredTone, setPreferredTone] = useState('friendly');
  const [autoSendEnabled, setAutoSendEnabled] = useState(true);
  const [customNotes, setCustomNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialContact) {
      setFirstName(initialContact.first_name);
      setLastName(initialContact.last_name || '');
      setBirthDate(initialContact.birth_date);
      setPreferredPlatform(initialContact.preferred_platform);
      setRecipientIdentifier(initialContact.recipient_identifier);
      setTimezone(initialContact.timezone);
      setRelationshipType(initialContact.relationship_type);
      setPreferredTone(initialContact.preferred_tone);
      setAutoSendEnabled(initialContact.auto_send_enabled);
      setCustomNotes(initialContact.custom_notes || '');
    } else {
      setFirstName('');
      setLastName('');
      setBirthDate('');
      setPreferredPlatform('telegram');
      setRecipientIdentifier('');
      setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
      setRelationshipType('Friend');
      setPreferredTone('friendly');
      setAutoSendEnabled(true);
      setCustomNotes('');
    }
    setError('');
  }, [initialContact, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        first_name: firstName.trim(),
        last_name: lastName.trim() || null,
        birth_date: birthDate,
        preferred_platform: preferredPlatform,
        recipient_identifier: recipientIdentifier.trim(),
        timezone,
        relationship_type: relationshipType,
        preferred_tone: preferredTone,
        auto_send_enabled: autoSendEnabled,
        custom_notes: customNotes.trim() || null,
      };

      if (initialContact) {
        await contactService.update(initialContact.id, payload);
      } else {
        await contactService.create(payload);
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save contact');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {initialContact ? 'Edit Contact' : 'Add New Contact'}
            </h3>
            <p className="text-xs text-slate-500">
              Set birthday, timezone, and delivery platform
            </p>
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">First Name *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Maya"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Lin"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Birthday Date *</label>
              <input
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship</label>
              <select
                value={relationshipType}
                onChange={(e) => setRelationshipType(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
              >
                <option value="Friend">Friend</option>
                <option value="Best Friend">Best Friend</option>
                <option value="Family">Family</option>
                <option value="Colleague">Colleague</option>
                <option value="Partner">Partner</option>
                <option value="Mentor">Mentor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Platform</label>
              <select
                value={preferredPlatform}
                onChange={(e) => setPreferredPlatform(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
              >
                <option value="telegram">Telegram Bot</option>
                <option value="whatsapp">WhatsApp Business Cloud</option>
                <option value="instagram">Instagram Messaging</option>
                <option value="mock">Sandbox Mock (Testing)</option>
                <option value="manual">Manual Copy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recipient ID *
              </label>
              <input
                type="text"
                required
                value={recipientIdentifier}
                onChange={(e) => setRecipientIdentifier(e.target.value)}
                placeholder={preferredPlatform === 'telegram' ? 'Chat ID or @handle' : preferredPlatform === 'whatsapp' ? '+1234567890' : '@username'}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
              >
                <option value="UTC">UTC</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
                <option value="Asia/Tokyo">Asia/Tokyo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default AI Tone</label>
              <select
                value={preferredTone}
                onChange={(e) => setPreferredTone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
              >
                <option value="friendly">Friendly 🥳</option>
                <option value="funny">Funny 🎭</option>
                <option value="emotional">Emotional ❤️</option>
                <option value="casual">Casual ☕</option>
                <option value="professional">Professional 👔</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Preferences</label>
            <textarea
              rows={2}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="e.g. Loves surprises, prefer morning text"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="autoSend"
              checked={autoSendEnabled}
              onChange={(e) => setAutoSendEnabled(e.target.checked)}
              className="w-4 h-4 text-lavender-600 rounded focus:ring-lavender-500 border-slate-300"
            />
            <label htmlFor="autoSend" className="text-xs text-slate-700 font-medium">
              Enable automated delivery at 12:00 AM on their birthday
            </label>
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
              {loading ? 'Saving...' : initialContact ? 'Update Contact' : 'Create Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

