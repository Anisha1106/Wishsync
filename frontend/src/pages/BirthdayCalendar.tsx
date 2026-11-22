import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Gift,
  Sparkles,
  Users
} from 'lucide-react';
import { contactService } from '../services/contactService';
import { Contact } from '../types';

export const BirthdayCalendar: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const data = await contactService.list();
        setContacts(data);
      } catch (err) {
        console.error('Failed to load contacts for calendar', err);
      } finally {
        setLoading(false);
      }
    };
    fetchContacts();
  }, []);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Get contacts whose birthday falls in this month and day
  const getBirthdaysForDay = (day: number) => {
    return contacts.filter((c) => {
      const parts = c.birth_date.split('-');
      const bMonth = parseInt(parts[1], 10) - 1;
      const bDay = parseInt(parts[2], 10);
      return bMonth === month && bDay === day;
    });
  };

  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const paddingArray = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Birthday Calendar</h1>
          <p className="text-sm text-slate-500 mt-1">
            Visual overview of annual recurring birthdays and upcoming milestones.
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleToday}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-sm"
          >
            Today
          </button>
          <div className="flex items-center bg-white border border-slate-200 rounded-xl shadow-sm p-1">
            <button
              onClick={handlePrevMonth}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-slate-800">
              {monthNames[month]} {year}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)]">
        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-2 mb-3 text-center">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="text-xs font-bold text-slate-400 uppercase tracking-wider py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Cells */}
        <div className="grid grid-cols-7 gap-2">
          {paddingArray.map((_, idx) => (
            <div key={`pad-${idx}`} className="h-28 rounded-2xl bg-slate-50/40 border border-transparent" />
          ))}

          {daysArray.map((day) => {
            const bdays = getBirthdaysForDay(day);
            const isToday =
              new Date().getDate() === day &&
              new Date().getMonth() === month &&
              new Date().getFullYear() === year;

            return (
              <div
                key={day}
                className={`h-28 p-2 rounded-2xl border transition-all flex flex-col justify-between ${
                  isToday
                    ? 'bg-lavender-50/60 border-lavender-300 shadow-sm'
                    : bdays.length > 0
                    ? 'bg-white border-lavender-100 shadow-sm'
                    : 'bg-white border-slate-100 hover:border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      isToday
                        ? 'bg-lavender-600 text-white'
                        : 'text-slate-700'
                    }`}
                  >
                    {day}
                  </span>
                  {bdays.length > 0 && (
                    <span className="text-xs">🎂</span>
                  )}
                </div>

                {/* Birthdays in cell */}
                <div className="space-y-1 overflow-y-auto max-h-16">
                  {bdays.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => navigate(`/contacts/${c.id}`)}
                      className="px-2 py-0.5 rounded-lg bg-lavender-100/70 hover:bg-lavender-200 text-lavender-800 text-[10px] font-semibold truncate cursor-pointer transition"
                      title={`${c.full_name} (${c.relationship_type})`}
                    >
                      {c.first_name}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

