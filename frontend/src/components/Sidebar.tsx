import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Brain,
  Sparkles,
  Calendar,
  Clock,
  History,
  Share2,
  Settings,
  LogOut,
  Gift
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface SidebarProps {
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const { user, logout } = useAuth();

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Contacts', href: '/contacts', icon: Users },
    { name: 'Memory Bank', href: '/memories', icon: Brain },
    { name: 'AI Wish Generator', href: '/generator', icon: Sparkles },
    { name: 'Birthday Calendar', href: '/calendar', icon: Calendar },
    { name: 'Scheduled Wishes', href: '/scheduled', icon: Clock },
    { name: 'Message History', href: '/history', icon: History },
    { name: 'Integrations', href: '/integrations', icon: Share2 },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <div className="w-64 bg-white border-r border-slate-100 flex flex-col h-full shadow-[0_0_20px_rgba(171,111,204,0.03)]">
      {/* Brand Logo */}
      <div className="p-6 flex items-center gap-3 border-b border-slate-50">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-lavender-600 to-lavender-400 flex items-center justify-center text-white shadow-md shadow-lavender-200">
          <Gift className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-slate-900 to-lavender-800 bg-clip-text text-transparent">
            WishSync
          </span>
          <span className="block text-[10px] uppercase font-semibold tracking-wider text-lavender-500">
            AI Platform
          </span>
        </div>
      </div>

      {/* Nav Items */}
      <div className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.href}
              onClick={onClose}
              end={item.href === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-lavender-50 text-lavender-700 font-semibold shadow-sm shadow-lavender-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>

      {/* User Footer */}
      <div className="p-4 border-t border-slate-100 bg-[#faf8fc]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-lavender-200 text-lavender-700 flex items-center justify-center font-bold text-xs uppercase flex-shrink-0">
              {user?.full_name ? user.full_name[0] : 'U'}
            </div>
            <div className="truncate">
              <p className="text-xs font-semibold text-slate-800 truncate">{user?.full_name}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Log Out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

