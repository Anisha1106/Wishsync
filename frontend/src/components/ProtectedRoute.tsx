import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf7fd]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-lavender-200 border-t-lavender-600 rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Loading WishSync...</p>
        </div>
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

