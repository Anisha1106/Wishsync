import api from './api';
import { Contact } from '../types';

export const contactService = {
  async list(search?: string): Promise<Contact[]> {
    const res = await api.get<Contact[]>('/contacts', { params: { search } });
    return res.data;
  },

  async get(id: number): Promise<Contact> {
    const res = await api.get<Contact>(`/contacts/${id}`);
    return res.data;
  },

  async create(data: Partial<Contact>): Promise<Contact> {
    const res = await api.post<Contact>('/contacts', data);
    return res.data;
  },

  async update(id: number, data: Partial<Contact>): Promise<Contact> {
    const res = await api.put<Contact>(`/contacts/${id}`, data);
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/contacts/${id}`);
  }
};

