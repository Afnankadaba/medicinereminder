export type MedicineType = 'pill' | 'tablet' | 'liquid' | 'injection' | 'inhaler' | 'other';

export interface Profile {
  id: string;
  name: string;
  avatarColor: string;
}

export interface Medicine {
  id: string;
  profileId: string;
  name: string;
  dosage: string; // e.g. "500mg", "10ml", "2 units"
  type: MedicineType;
  frequency: 'once' | 'twice' | 'thrice' | 'custom';
  times: string[]; // e.g. ["08:00", "20:00"]
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (optional)
  notes: string;
  colorTag: string; // Tailwind color class, e.g. "blue", "emerald", "amber", "rose", "violet"
  active: boolean;
  currentCount: number; // For refill tracking (e.g. 30)
  lowStockThreshold: number; // Reorder threshold (e.g. 7)
  refillAmount: number; // Standard refill package amount (e.g. 30)
}

export type DoseStatus = 'taken' | 'skipped' | 'snoozed' | 'missed' | 'upcoming';

export interface DoseHistoryItem {
  id: string;
  profileId: string;
  medicineId: string;
  medicineName: string;
  dosage: string;
  type: MedicineType;
  colorTag: string;
  scheduledTime: string; // "HH:MM"
  date: string; // "YYYY-MM-DD"
  status: 'taken' | 'skipped' | 'snoozed';
  actionTimestamp: number; // Date.now() when marked
  snoozedUntil?: number; // timestamp in ms
}

export interface AlertState {
  active: boolean;
  medicineId: string;
  medicineName: string;
  dosage: string;
  type: MedicineType;
  colorTag: string;
  scheduledTime: string;
  date: string;
  snoozedTimesCount: number;
}

export interface AppSettings {
  soundEnabled: boolean;
  defaultSnoozeDurationMin: number; // 5, 10, 15
  notificationsPermissionRequested: boolean;
  theme: 'light' | 'dark';
}
