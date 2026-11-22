import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Contacts } from './pages/Contacts';
import { ContactDetails } from './pages/ContactDetails';
import { MemoryBank } from './pages/MemoryBank';
import { AIWishGenerator } from './pages/AIWishGenerator';
import { BirthdayCalendar } from './pages/BirthdayCalendar';
import { ScheduledMessages } from './pages/ScheduledMessages';
import { MessageHistory } from './pages/MessageHistory';
import { Integrations } from './pages/Integrations';
import { Settings } from './pages/Settings';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected SaaS Application Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/contacts" element={<Contacts />} />
              <Route path="/contacts/:id" element={<ContactDetails />} />
              <Route path="/memories" element={<MemoryBank />} />
              <Route path="/generator" element={<AIWishGenerator />} />
              <Route path="/calendar" element={<BirthdayCalendar />} />
              <Route path="/scheduled" element={<ScheduledMessages />} />
              <Route path="/history" element={<MessageHistory />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;

