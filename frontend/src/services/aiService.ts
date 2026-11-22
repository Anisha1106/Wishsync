import api from './api';
import { GenerateWishResponse } from '../types';

export const aiService = {
  async generateWish(data: {
    contact_id: number;
    tone?: string;
    length?: string;
    custom_instructions?: string;
  }): Promise<GenerateWishResponse> {
    const res = await api.post<GenerateWishResponse>('/ai/generate-message', data);
    return res.data;
  },

  async regenerateWish(data: {
    contact_id: number;
    tone?: string;
    length?: string;
    custom_instructions?: string;
  }): Promise<GenerateWishResponse> {
    const res = await api.post<GenerateWishResponse>('/ai/regenerate-message', data);
    return res.data;
  }
};

