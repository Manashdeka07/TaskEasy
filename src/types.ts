export type Role = 'Admin' | 'Employee';

export interface User {
  id: string;
  empId?: string;
  name: string;
  email: string;
  mobile: string;
  designation: string;
  role: Role;
  isActive: boolean;
  password?: string;
}

export interface Department {
  id: string;
  name: string;
  isActive: boolean;
  telegramChatId?: string;
}

// Backwards compatibility alias
export type Category = Department;

export interface Designation {
  id: string;
  name: string;
  isActive: boolean;
}

export interface StatusMaster {
  name: string;
  isActive: boolean;
}

export interface SimpleTask {
  id: string;
  recurringTaskId?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  title: string;
  firm: string;
  owner: string; // Admin's name
  category: string;
  assignees: string[]; // Email or name of users
  remarks: string; // notes
  priority: 'Low' | 'Medium' | 'High';
  dueDate: string; // YYYY-MM-DD
  status: string; // "Pending", "In Progress", "Completed", etc.
  createdAt?: string; // YYYY-MM-DD
  createdBy?: string;
  lastUpdateDate: string;
  lastUpdateRemarks: string;
  photoUrl?: string; // Task Photo
  lastUpdatePhotoUrl?: string; // UPDATE PHOTO
  multiplePhotos?: string[]; // JSON array for multiple add photos (no limit)
  lastUpdateMultiplePhotos?: string[]; // JSON array for multiple update photos (no limit)
  nextActionDate?: string; // YYYY-MM-DD
}


export interface SimpleTaskActionLog {
  id: string;
  taskId: string;
  updateDate: string; // YYYY-MM-DD HH:MM
  updatedBy: string; // User name
  status: string;
  remarks: string;
  minutes?: string;
  updatePhotoUrl?: string; // UPDATE PHOTO
  updateMultiplePhotos?: string[]; // Multiple photos history for logs
  nextActionDate?: string; // YYYY-MM-DD
}

export interface RecurringTask {
  id: string;
  title: string;
  firm?: string;
  owner: string;
  category: string;
  assignees: string[];
  remarks: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Active' | 'Paused';
  recurrenceType: 'Fixed Days' | 'Fixed Interval' | 'Weekly' | 'Monthly' | 'Yearly';
  fixedDays?: string[]; // e.g. ["Mon", "Wed", "Fri"] or specific day names
  weeklyDay?: string; // e.g. "Monday"
  monthlyDay?: number; // e.g. 15
  yearlyMonthDay?: string; // e.g. "05-20"
  createdAt: string;
  lastTriggeredDate?: string;
  goal?: string;
  startDate?: string;
  frequencyDays?: number;
}

export interface RecurringTaskActionLog {
  id: string;
  recurringTaskId: string;
  recurringTaskTitle: string;
  triggerDate: string; // YYYY-MM-DD HH:MM
  status: string; // "Triggered" | "Paused" | "Activated"
  remarks: string;
}

export interface OrgSettingRecord {
  id: string;
  name: string;
  logo: string;
  address: string;
  isActive: boolean;
}



