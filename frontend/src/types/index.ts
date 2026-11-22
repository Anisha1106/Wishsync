export interface User {
  id: number;
  email: string;
  full_name: string;
  default_timezone: string;
  created_at: string;
}

export interface Contact {
  id: number;
  user_id: number;
  first_name: string;
  last_name?: string | null;
  full_name: string;
  birth_date: string;
  preferred_platform: 'telegram' | 'whatsapp' | 'instagram' | 'mock' | 'manual' | string;
  recipient_identifier: string;
  timezone: string;
  auto_send_enabled: boolean;
  relationship_type: string;
  preferred_tone: string;
  custom_notes?: string | null;
  days_until_birthday?: number;
  is_birthday_today?: boolean;
  memories_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ContactMemory {
  id: number;
  user_id: number;
  contact_id: number;
  category: 'shared_memory' | 'hobby' | 'interest' | 'event' | 'preference' | string;
  title?: string | null;
  content: string;
  emotional_tone?: string | null;
  importance_score: number;
  chunks_count?: number;
  has_embeddings: boolean;
  created_at: string;
  updated_at: string;
}

export interface RetrievedMemoryChunk {
  chunk_id: number;
  memory_id: number;
  contact_id: number;
  chunk_text: string;
  category: string;
  title: string;
  emotional_tone: string;
  similarity_score: number;
}

export interface GenerateWishResponse {
  generated_message: string;
  recipient_name: string;
  relationship: string;
  tone: string;
  length: string;
  retrieved_memories: RetrievedMemoryChunk[];
  source_memory_ids: number[];
  is_fallback: boolean;
  prompt_preview: string;
}

export interface BirthdayMessage {
  id: number;
  user_id: number;
  contact_id: number;
  contact_name: string;
  scheduled_for_date: string;
  target_delivery_time: string;
  content: string;
  tone: string;
  length_preference: string;
  status: 'pending' | 'scheduled' | 'sent' | 'failed' | 'cancelled' | 'manually_copied' | string;
  platform: string;
  recipient: string;
  generated_by_ai: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlatformStatus {
  platform: 'telegram' | 'whatsapp' | 'instagram' | 'mock' | string;
  is_connected: boolean;
  is_active: boolean;
  account_details?: Record<string, any> | null;
  verified_at?: string | null;
  official_api_info: string;
}

export interface MessageLog {
  id: number;
  message_id: number;
  platform: string;
  recipient: string;
  status: string;
  error_message?: string | null;
  executed_at?: string | null;
}

export interface DashboardStats {
  total_contacts: number;
  today_birthdays_count: number;
  upcoming_birthdays_count: number;
  scheduled_messages_count: number;
  sent_messages_count: number;
  failed_messages_count: number;
  today_birthdays: Contact[];
  upcoming_birthdays: Contact[];
  recent_logs: MessageLog[];
}

