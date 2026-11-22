import api from './api';
import { ContactMemory } from '../types';

export const memoryService = {
  async listForContact(contactId: number): Promise<ContactMemory[]> {
    const res = await api.get<ContactMemory[]>(`/contacts/${contactId}/memories`);
    return res.data;
  },

  async add(contactId: number, data: { category: string; title?: string; content: string; emotional_tone?: string; importance_score?: number }): Promise<ContactMemory> {
    const res = await api.post<ContactMemory>(`/contacts/${contactId}/memories`, data);
    return res.data;
  },

  async update(id: number, data: Partial<ContactMemory>): Promise<ContactMemory> {
    const res = await api.put<ContactMemory>(`/memories/${id}`, data);
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/memories/${id}`);
  }
};

