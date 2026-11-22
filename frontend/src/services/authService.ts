import api from './api';
import { User } from '../types';

export const authService = {
  async register(data: { email: string; password: string; full_name: string; default_timezone: string }) {
    const res = await api.post<{ access_token: string; token_type: string; user: User }>('/auth/register', data);
    localStorage.setItem('wishsync_token', res.data.access_token);
    localStorage.setItem('wishsync_user', JSON.stringify(res.data.user));
    return res.data;
  },

  async login(data: { email: string; password: string }) {
    const res = await api.post<{ access_token: string; token_type: string; user: User }>('/auth/login', data);
    localStorage.setItem('wishsync_token', res.data.access_token);
    localStorage.setItem('wishsync_user', JSON.stringify(res.data.user));
    return res.data;
  },

  async getMe(): Promise<User> {
    const res = await api.get<User>('/auth/me');
    localStorage.setItem('wishsync_user', JSON.stringify(res.data));
    return res.data;
  },

  async updateMe(data: { full_name?: string; default_timezone?: string; password?: string }): Promise<User> {
    const res = await api.put<User>('/auth/me', data);
    localStorage.setItem('wishsync_user', JSON.stringify(res.data));
    return res.data;
  },

  logout() {
    localStorage.removeItem('wishsync_token');
    localStorage.removeItem('wishsync_user');
  },

  getCurrentUser(): User | null {
    const stored = localStorage.getItem('wishsync_user');
    return stored ? JSON.parse(stored) : null;
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem('wishsync_token');
  }
};

