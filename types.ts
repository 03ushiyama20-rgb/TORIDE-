
export enum StaffRole {
  PT = 'PT',
  OT = 'OT',
  ST = 'ST',
  TRAINER = 'TRAINER'
}

export interface Staff {
  id: number;
  name: string;
  role: StaffRole;
}

export type ContractStatus = 'prospective' | 'contracted' | 'ongoing' | 'terminated';

export interface Customer {
  id: number;
  name: string;
  kana: string;
  phone: string;
  memo: string;
  gender?: 'male' | 'female' | 'other';
  age?: number;
  contractStatus?: ContractStatus;
  assignedStaffId?: number;
}

export enum ScheduleStatus {
  AVAILABLE = 'available',
  BOOKED = 'booked',
  COMPLETED = 'completed',
  UNAVAILABLE = 'unavailable'
}

export interface SlotDetail {
  status: ScheduleStatus;
  customerName?: string;
}

export interface ScheduleData {
  [key: string]: SlotDetail;
}

export interface Notification {
  message: string;
  type: 'success' | 'error' | 'info';
}

export type ViewMode = 'schedule' | 'dashboard' | 'staff' | 'customers';
export type CalendarMode = 'day' | 'week' | 'month';
