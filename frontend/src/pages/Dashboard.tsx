import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Gift,
  Clock,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  Calendar,
  Send,
  Plus,
  ArrowRight,
  TrendingUp,
  Brain
} from 'lucide-react';
import { dashboardService } from '../services/messageService';
import { DashboardStats, Contact } from '../types';
import { ContactModal } from '../components/ContactModal';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const navigate = useNavigate();

  const loadStats = async () => {
    try {
      const data = await dashboardService.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load dashboard stats', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-lavender-200 border-t-lavender-600 rounded-full animate-spin" />
      </div>
    );
  }

  const deliveryRate =
    stats && (stats.sent_messages_count + stats.failed_messages_count) > 0
      ? Math.round(
          (stats.sent_messages_count / (stats.sent_messages_count + stats.failed_messages_count)) * 100
        )
      : 100;

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Overview Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time birthday automation, vector memory bank & scheduled deliveries.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsContactModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-lavender-600 hover:bg-lavender-700 rounded-xl shadow-sm shadow-lavender-200 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Contact</span>
          </button>
          <button
            onClick={() => navigate('/generator')}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-lavender-800 bg-lavender-100 hover:bg-lavender-200 rounded-xl transition shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-lavender-600" />
            <span>AI Wish Generator</span>
          </button>
        </div>
      </div>

      {/* Today's Birthday Highlight Banner */}
      {stats && stats.today_birthdays && stats.today_birthdays.length > 0 && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-lavender-600 via-lavender-700 to-purple-800 text-white shadow-xl shadow-lavender-200 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white text-2xl">
              🎂
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-semibold tracking-wide uppercase mb-1">
                Celebration Today!
              </div>
              <h2 className="text-xl font-bold">
                {stats.today_birthdays.map((c) => c.full_name).join(', ')} has a birthday today!
              </h2>
              <p className="text-xs text-lavender-100 mt-0.5">
                Target delivery: 12:00 AM ({stats.today_birthdays[0]?.timezone}).
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(`/contacts/${stats.today_birthdays[0]?.id}`)}
            className="px-5 py-2.5 rounded-xl bg-white text-lavender-700 hover:bg-lavender-50 font-semibold text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            <span>View & Wish</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Contacts */}
        <div className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_2px_12px_rgba(171,111,204,0.04)]">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Contacts</span>
            <Users className="w-4 h-4 text-lavender-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.total_contacts || 0}</p>
          <p className="text-[11px] text-slate-400 mt-1">Active in directory</p>
        </div>

        {/* Upcoming Birthdays */}
        <div className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_2px_12px_rgba(171,111,204,0.04)]">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Upcoming</span>
            <Gift className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.upcoming_birthdays_count || 0}</p>
          <p className="text-[11px] text-slate-400 mt-1">Next 30 days</p>
        </div>

        {/* Scheduled Wishes */}
        <div className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_2px_12px_rgba(171,111,204,0.04)]">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Scheduled</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.scheduled_messages_count || 0}</p>
          <p className="text-[11px] text-slate-400 mt-1">Queued for 12:00 AM</p>
        </div>

        {/* Sent Wishes */}
        <div className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_2px_12px_rgba(171,111,204,0.04)]">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Delivered</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.sent_messages_count || 0}</p>
          <p className="text-[11px] text-slate-400 mt-1">Official platform delivery</p>
        </div>

        {/* Success Rate */}
        <div className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_2px_12px_rgba(171,111,204,0.04)]">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Reliability</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{deliveryRate}%</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Automated execution</p>
        </div>
      </div>

      {/* Grid: Upcoming Birthdays & Recent Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Birthdays (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-50">
            <div>
              <h3 className="font-bold text-base text-slate-900">Upcoming Birthdays</h3>
              <p className="text-xs text-slate-500 mt-0.5">Recipients arriving in the next 30 days</p>
            </div>
            <button
              onClick={() => navigate('/contacts')}
              className="text-xs font-semibold text-lavender-600 hover:text-lavender-700 flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-50 mt-2">
            {stats?.upcoming_birthdays && stats.upcoming_birthdays.length > 0 ? (
              stats.upcoming_birthdays.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => navigate(`/contacts/${contact.id}`)}
                  className="py-3.5 px-2 flex items-center justify-between hover:bg-slate-50/60 rounded-xl transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-lavender-100 text-lavender-700 flex items-center justify-center font-bold text-xs uppercase group-hover:scale-105 transition">
                      {contact.first_name[0]}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">{contact.full_name}</h4>
                      <p className="text-xs text-slate-400">
                        {contact.relationship_type} • {contact.birth_date} • {contact.preferred_platform}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-lavender-50 text-lavender-700 border border-lavender-100">
                      In {contact.days_until_birthday} days
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate('/generator', { state: { contactId: contact.id } });
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-lavender-600 hover:bg-lavender-50 transition"
                      title="Generate Wish"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center">
                <Gift className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-600">No upcoming birthdays in the next 30 days</p>
                <p className="text-xs text-slate-400 mt-1">Add contacts to start automated tracking</p>
              </div>
            )}
          </div>
        </div>

        {/* Message Delivery Logs (1 Col) */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-50">
              <div>
                <h3 className="font-bold text-base text-slate-900">Recent Delivery Logs</h3>
                <p className="text-xs text-slate-500 mt-0.5">Automated execution trail</p>
              </div>
              <button
                onClick={() => navigate('/history')}
                className="text-xs font-semibold text-lavender-600 hover:text-lavender-700"
              >
                All
              </button>
            </div>

            <div className="space-y-3 mt-4">
              {stats?.recent_logs && stats.recent_logs.length > 0 ? (
                stats.recent_logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-2xl bg-slate-50/70 border border-slate-100 text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-800 capitalize">
                        {log.platform} • {log.recipient}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          log.status === 'success'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-100'
                        }`}
                      >
                        {log.status}
                      </span>
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      {log.executed_at ? new Date(log.executed_at).toLocaleString() : 'Just now'}
                    </p>
                    {log.error_message && (
                      <p className="text-rose-600 mt-1 text-[11px] truncate">{log.error_message}</p>
                    )}
                  </div>
                ))
              ) : (
                <div className="py-12 text-center">
                  <CheckCircle className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                  <p className="text-xs font-medium text-slate-500">No delivery logs recorded yet</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-50 text-center">
            <span className="text-[11px] text-slate-400">
              Celery Beat scheduler scans every 60s for 12:00 AM delivery
            </span>
          </div>
        </div>
      </div>

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSaved={loadStats}
      />
    </div>
  );
};

