/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  xp: number;
  level: number;
  streak: number;
  lastActiveDate?: string;
  createdAt: string;
  settings: UserSettings;
  achievements?: {
    id: string;
    title: string;
    description: string;
    unlockedAt: string;
  }[];
}

export interface UserSettings {
  theme: "light" | "dark";
  language: string;
  timeZone: string;
  notificationPreferences: {
    email: boolean;
    browser: boolean;
    reminderTimeMinutes: number; // e.g. 15, 30, 60 minutes before
  };
  defaultCategory: string;
  defaultPriority: Priority;
  dateFormat: string;
  timeFormat: "12h" | "24h";
}

export type Priority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled" | "archived";

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface Attachment {
  id: string;
  name: string;
  type: string; // mime type
  size: number; // bytes
  data: string; // Base64 content
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string; // category id or name
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:MM
  status: TaskStatus;
  progress: number; // 0 to 100
  tags: string[];
  notes: string; // Rich markdown text
  checklist: ChecklistItem[];
  estimatedTime: number; // In minutes
  actualTime: number; // In minutes
  isPinned: boolean;
  isImportant: boolean;
  isArchived: boolean;
  recurring: {
    frequency: "none" | "daily" | "weekly" | "monthly" | "yearly" | "custom";
    interval?: number; // e.g. every X days
  };
  attachments: Attachment[];
  createdDate: string;
  updatedDate: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  color: string; // Tailwind hex or class color
  isCustom: boolean;
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: string; // e.g. "task_created", "task_completed"
  details: string;
  timestamp: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string; // Lucide icon name
  unlockedAt?: string;
  xpValue: number;
  requirementType: "tasks_completed" | "streak_reached" | "pomodoros_completed" | "level_reached";
  requirementValue: number;
}
