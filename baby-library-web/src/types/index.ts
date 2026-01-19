export type BookStatus = 'unread' | 'read';

export interface Book {
  id: string;
  title: string;
  icon: string; // Emoji character like 🦁, 🚗
  status: BookStatus;
  readCount: number;
  lastReadDate?: string; // ISO date string
}

export interface UserStats {
  totalRead: number;
  streakDays: number;
  level: number;
}
