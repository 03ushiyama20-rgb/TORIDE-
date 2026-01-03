
import React from 'react';
import { StaffRole, ScheduleStatus } from './types';

export const ROLE_CONFIG = {
  [StaffRole.PT]: { label: 'PT (理学療法士)', color: 'bg-blue-100 text-blue-800', border: 'border-blue-200' },
  [StaffRole.OT]: { label: 'OT (作業療法士)', color: 'bg-green-100 text-green-800', border: 'border-green-200' },
  [StaffRole.ST]: { label: 'ST (言語聴覚士)', color: 'bg-orange-100 text-orange-800', border: 'border-orange-200' },
  [StaffRole.TRAINER]: { label: 'トレーナー', color: 'bg-purple-100 text-purple-800', border: 'border-purple-200' },
};

// 30分間隔のスロット。提供時間は1時間（2スロット分）を想定。
export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', 
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', 
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', 
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', 
  '21:00'
];

export const STATUS_CONFIG = {
  [ScheduleStatus.AVAILABLE]: { label: '対応可能', color: 'bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold border-blue-200' },
  [ScheduleStatus.BOOKED]: { label: '予約済み', color: 'bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold border-rose-200' },
  [ScheduleStatus.COMPLETED]: { label: '実施済み', color: 'bg-gray-600 hover:bg-gray-700 text-white font-bold border-gray-600' },
  [ScheduleStatus.UNAVAILABLE]: { label: '', color: 'bg-gray-50/50 hover:bg-gray-100 border-transparent text-gray-300' },
};

export const DEMO_STAFF_DATA: { id: number; name: string; role: StaffRole }[] = [
  { id: 1, name: '佐藤 健', role: StaffRole.PT },
  { id: 2, name: '鈴木 花子', role: StaffRole.OT },
  { id: 3, name: '田中 剛', role: StaffRole.PT },
  { id: 4, name: '高橋 優子', role: StaffRole.ST },
];

export const DatabaseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path>
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
  </svg>
);
