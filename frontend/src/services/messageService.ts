import api from './api';
import { BirthdayMessage, PlatformStatus, DashboardStats } from '../types';

export const messageService = {
  async schedule(data: {
    contact_id: number;
    content?: string;
    tone?: string;
    length?: string;
  }): Promise<BirthdayMessage> {
    const res = await api.post<BirthdayMessage>('/messages/schedule', data);
    return res.data;
  },

  async getScheduled(): Promise<BirthdayMessage[]> {
    const res = await api.get<BirthdayMessage[]>('/messages/scheduled');
    return res.data;
  },

  async getHistory(): Promise<BirthdayMessage[]> {
    const res = await api.get<BirthdayMessage[]>('/messages/history');
    return res.data;
  },

  async cancel(id: number): Promise<void> {
    await api.delete(`/messages/${id}/schedule`);
  },

  async sendNow(id: number): Promise<BirthdayMessage> {
    const res = await api.post<BirthdayMessage>(`/messages/${id}/send-now`);
    return res.data;
  },

  async markCopied(id: number): Promise<BirthdayMessage> {
    const res = await api.post<BirthdayMessage>(`/messages/${id}/mark-copied`);
    return res.data;
  }
};

export const integrationService = {
  async list(): Promise<PlatformStatus[]> {
    const res = await api.get<PlatformStatus[]>('/integrations');
    return res.data;
  },

  async connect(platform: string, credentials: Record<string, any>): Promise<PlatformStatus> {
    const res = await api.post<PlatformStatus>(`/integrations/${platform}/connect`, { credentials });
    return res.data;
  },

  async disconnect(platform: string): Promise<void> {
    await api.delete(`/integrations/${platform}/disconnect`);
  },

  async test(platform: string, recipient: string, message?: string) {
    const res = await api.post(`/integrations/${platform}/test`, null, {
      params: { recipient, message }
    });
    return res.data;
  }
};

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const res = await api.get<DashboardStats>('/dashboard/stats');
    return res.data;
  }
};

