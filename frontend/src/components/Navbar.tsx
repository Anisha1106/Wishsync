import React from 'react';
import { Menu, Sparkles, Clock, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface NavbarProps {
  onMenuToggle: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onMenuToggle }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
          <Globe className="w-3.5 h-3.5 text-lavender-500" />
          <span>Zone: <strong className="text-slate-700">{user?.default_timezone || 'UTC'}</strong></span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/generator')}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-lavender-100 text-lavender-800 hover:bg-lavender-200 transition-colors shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-lavender-600" />
          <span>Generate Wish</span>
        </button>

        <button
          onClick={() => navigate('/scheduled')}
          className="p-2 rounded-full text-slate-500 hover:bg-slate-100 transition-colors"
          title="Scheduled Messages"
        >
          <Clock className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-lavender-500 to-lavender-300 text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
            {user?.full_name ? user.full_name[0] : 'U'}
          </div>
          <span className="text-xs font-semibold text-slate-700 hidden md:inline">
            {user?.full_name}
          </span>
        </div>
      </div>
    </header>
  );
};

