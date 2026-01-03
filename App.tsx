
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Users, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Trash2,
  CheckCircle2,
  Activity,
  Settings,
  UserPlus,
  X,
  LayoutGrid,
  List,
  Download,
  BarChart3,
  FileSpreadsheet,
  Contact,
  Search,
  UserCheck,
  Filter,
  TrendingUp,
  Clock,
  Briefcase,
  AlertCircle,
  RotateCcw,
  UserX,
  UserRound,
  ShieldCheck,
  Hash,
  PieChart,
  CalendarDays
} from 'lucide-react';
import { 
  Staff, 
  StaffRole, 
  ScheduleData, 
  ScheduleStatus, 
  Notification, 
  ViewMode, 
  CalendarMode,
  Customer,
  ContractStatus
} from './types';
import { 
  ROLE_CONFIG, 
  TIME_SLOTS, 
  STATUS_CONFIG, 
  DEMO_STAFF_DATA, 
  DatabaseIcon 
} from './constants';

// --- Date Utilities ---
const getFormattedDateKey = (date: Date) => {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

const addDays = (date: Date, days: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const getStartOfWeek = (date: Date) => {
  const result = new Date(date);
  const day = result.getDay();
  const diff = result.getDate() - day;
  result.setDate(diff);
  return result;
};

const getWeekDays = (startDate: Date) => {
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(addDays(startDate, i));
  }
  return days;
};

const getMonthDays = (year: number, month: number) => {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const days = [];
  const startPadding = firstDay.getDay();
  for (let i = startPadding; i > 0; i--) {
    days.push(addDays(firstDay, -i));
  }
  for (let i = 1; i <= lastDay.getDate(); i++) {
    days.push(new Date(year, month, i));
  }
  const remainingCells = 42 - days.length;
  for (let i = 1; i <= remainingCells; i++) {
    days.push(addDays(lastDay, i));
  }
  return days;
};

const CONTRACT_LABELS: Record<ContractStatus, { label: string; color: string }> = {
  prospective: { label: '見込み', color: 'bg-orange-50 text-orange-600 border-orange-100' },
  contracted: { label: '成約', color: 'bg-green-50 text-green-600 border-green-100' },
  ongoing: { label: '継続中', color: 'bg-blue-50 text-blue-600 border-blue-100' },
  terminated: { label: '終了', color: 'bg-gray-50 text-gray-500 border-gray-100' },
};

export default function App() {
  const [currentView, setCurrentView] = useState<ViewMode>(() => (localStorage.getItem('toride_view') as ViewMode) || 'schedule');
  const [calendarMode, setCalendarMode] = useState<CalendarMode>(() => (localStorage.getItem('toride_cal_mode') as CalendarMode) || 'day');
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const saved = localStorage.getItem('toride_date');
    return saved ? new Date(saved) : new Date();
  });
  
  const [staffList, setStaffList] = useState<Staff[]>(() => {
    const saved = localStorage.getItem('toride_staff');
    return saved ? JSON.parse(saved) : DEMO_STAFF_DATA;
  });
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('toride_customers');
    return saved ? JSON.parse(saved) : [];
  });
  const [scheduleData, setScheduleData] = useState<ScheduleData>(() => {
    const saved = localStorage.getItem('toride_schedule');
    return saved ? JSON.parse(saved) : {};
  });

  const [selectedRole, setSelectedRole] = useState<StaffRole | 'ALL'>('ALL');
  const [notification, setNotification] = useState<Notification | null>(null);
  const [settingsModal, setSettingsModal] = useState(false);
  const [bookingModal, setBookingModal] = useState<{isOpen: boolean; key: string; staffId: number; time: string} | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [directorySearch, setDirectorySearch] = useState('');

  const [newStaff, setNewStaff] = useState({ name: '', role: StaffRole.PT });
  const [newCustomer, setNewCustomer] = useState<Partial<Customer>>({ 
    name: '', kana: '', phone: '', memo: '', gender: 'male', age: 70, contractStatus: 'prospective' 
  });

  // Persistence
  useEffect(() => { localStorage.setItem('toride_view', currentView); }, [currentView]);
  useEffect(() => { localStorage.setItem('toride_cal_mode', calendarMode); }, [calendarMode]);
  useEffect(() => { localStorage.setItem('toride_date', currentDate.toISOString()); }, [currentDate]);
  useEffect(() => { localStorage.setItem('toride_staff', JSON.stringify(staffList)); }, [staffList]);
  useEffect(() => { localStorage.setItem('toride_customers', JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem('toride_schedule', JSON.stringify(scheduleData)); }, [scheduleData]);

  const showNotification = (message: string, type: Notification['type'] = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const getNextSlotTime = (currentTime: string) => {
    const index = TIME_SLOTS.indexOf(currentTime);
    return index !== -1 && index < TIME_SLOTS.length - 1 ? TIME_SLOTS[index + 1] : null;
  };

  const handleToggleSlot = (staffId: number, date: Date, time: string) => {
    const dateKey = getFormattedDateKey(date);
    const key = `${staffId}_${dateKey}_${time}`;
    const current = scheduleData[key];

    if (!current || current.status === ScheduleStatus.UNAVAILABLE) {
      setScheduleData(prev => ({ ...prev, [key]: { status: ScheduleStatus.AVAILABLE } }));
    } else if (current.status === ScheduleStatus.AVAILABLE) {
      setBookingModal({ isOpen: true, key, staffId, time });
    } else if (current.status === ScheduleStatus.BOOKED) {
      setScheduleData(prev => ({ ...prev, [key]: { ...prev[key], status: ScheduleStatus.COMPLETED } }));
    } else {
      setScheduleData(prev => ({ ...prev, [key]: { status: ScheduleStatus.UNAVAILABLE } }));
    }
  };

  const handleCancelAvailability = () => {
    if (bookingModal) {
      setScheduleData(prev => ({ ...prev, [bookingModal.key]: { status: ScheduleStatus.UNAVAILABLE } }));
      setBookingModal(null);
      showNotification('対応可能枠を取り消しました', 'info');
    }
  };

  const jumpToDate = (date: Date) => {
    setCurrentDate(date);
    setCalendarMode('day');
  };

  const handleAssignCustomer = (customerName: string) => {
    if (bookingModal) {
      const dateKey = getFormattedDateKey(currentDate);
      const nextTime = getNextSlotTime(bookingModal.time);
      if (!nextTime) {
        showNotification('最終スロットのため、1時間の予約枠を確保できません', 'error');
        return;
      }
      const nextKey = `${bookingModal.staffId}_${dateKey}_${nextTime}`;
      const nextSlot = scheduleData[nextKey];
      if (nextSlot?.status !== ScheduleStatus.AVAILABLE) {
        showNotification('次の30分枠が「対応可能」ではないため、予約できません', 'error');
        return;
      }
      setScheduleData(prev => ({ 
        ...prev, 
        [bookingModal.key]: { status: ScheduleStatus.BOOKED, customerName },
        [nextKey]: { status: ScheduleStatus.BOOKED, customerName }
      }));
      setBookingModal(null);
      setCustomerSearch('');
      showNotification(`${customerName} 様の予約（1時間）を登録しました`);
    }
  };

  const getStaffDailyStats = (staffId: number, date: Date) => {
    const keyPrefix = `${staffId}_${getFormattedDateKey(date)}_`;
    let availableCount = 0, bookedCount = 0, completedCount = 0;
    TIME_SLOTS.forEach(t => {
      const slot = scheduleData[keyPrefix + t];
      if (slot?.status === ScheduleStatus.AVAILABLE) availableCount++;
      if (slot?.status === ScheduleStatus.BOOKED) bookedCount++;
      if (slot?.status === ScheduleStatus.COMPLETED) completedCount++;
    });
    return { available: availableCount / 2, booked: (bookedCount + completedCount) / 2, total: (availableCount + bookedCount + completedCount) / 2 };
  };

  const getTeamDailyTotalHours = (date: Date) => {
    return staffList.reduce((acc, s) => acc + getStaffDailyStats(s.id, date).booked, 0);
  };

  const filteredCustomers = useMemo(() => {
    const term = directorySearch.toLowerCase().trim();
    if (!term) return customers;
    return customers.filter(c => c.name.toLowerCase().includes(term) || c.kana.toLowerCase().includes(term) || c.phone.includes(term));
  }, [customers, directorySearch]);

  const dashboardAnalysis = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + 1;
    const staffStats = staffList.map(s => {
      let availableCount = 0, bookedCount = 0, completedCount = 0;
      Object.entries(scheduleData).forEach(([key, val]) => {
        if (key.startsWith(`${s.id}_${year}-${month}-`)) {
          if (val.status === ScheduleStatus.AVAILABLE) availableCount++;
          if (val.status === ScheduleStatus.BOOKED) bookedCount++;
          if (val.status === ScheduleStatus.COMPLETED) completedCount++;
        }
      });
      const totalHoursAvailable = (availableCount + bookedCount + completedCount) / 2;
      const bookedHours = (bookedCount + completedCount) / 2;
      return { 
        ...s, 
        available: availableCount / 2, 
        booked: bookedHours, 
        total: totalHoursAvailable 
      };
    });
    
    const uniqueCustomersSize = new Set(
      Object.entries(scheduleData)
        .filter(([k,v]) => k.includes(`_${year}-${month}-`) && v.customerName)
        .map(([k,v]) => v.customerName)
    ).size;
    
    const totalBookedHours = Object.entries(scheduleData)
      .filter(([k,v]) => k.includes(`_${year}-${month}-`) && (v.status === ScheduleStatus.BOOKED || v.status === ScheduleStatus.COMPLETED))
      .length / 2;
      
    const totalCapacityHours = staffStats.reduce((acc, curr) => acc + curr.total, 0);

    return { staffStats, uniqueCustomers: uniqueCustomersSize, totalHours: totalBookedHours, capacity: totalCapacityHours };
  }, [staffList, scheduleData, currentDate]);

  const renderDayView = () => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1200px] border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="sticky left-0 bg-gray-50 z-10 p-4 text-left w-48 border-r border-gray-200 shadow-md">
              <span className="text-xs font-black text-gray-500 uppercase tracking-widest text-center block">スタッフ</span>
            </th>
            {TIME_SLOTS.map(t => (
              <th key={t} className="p-2 text-center border-r border-gray-100 min-w-[70px]">
                <span className="text-[10px] font-black text-gray-700">{t}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {(selectedRole === 'ALL' ? staffList : staffList.filter(s => s.role === selectedRole)).map(staff => (
            <tr key={staff.id} className="group hover:bg-gray-50">
              <td className="sticky left-0 bg-white group-hover:bg-gray-50 z-10 p-4 border-r border-gray-200 shadow-md">
                <div className="font-black text-gray-900 leading-tight">{staff.name}</div>
                <div className={`text-[9px] px-1.5 py-0.5 rounded w-fit mt-1 border font-black ${ROLE_CONFIG[staff.role].color} ${ROLE_CONFIG[staff.role].border}`}>
                  {ROLE_CONFIG[staff.role].label.split(' ')[0]}
                </div>
              </td>
              {TIME_SLOTS.map((t, idx) => {
                const dateKey = getFormattedDateKey(currentDate);
                const key = `${staff.id}_${dateKey}_${t}`;
                const slot = scheduleData[key];
                const status = slot?.status || ScheduleStatus.UNAVAILABLE;
                const config = STATUS_CONFIG[status];
                const prevTime = idx > 0 ? TIME_SLOTS[idx - 1] : null;
                const prevKey = prevTime ? `${staff.id}_${dateKey}_${prevTime}` : null;
                const prevSlot = prevKey ? scheduleData[prevKey] : null;
                const isContinuation = slot?.customerName && prevSlot?.customerName === slot.customerName && slot.status === ScheduleStatus.BOOKED && prevSlot.status === ScheduleStatus.BOOKED;
                return (
                  <td key={t} className={`p-0.5 border-r border-gray-100 ${isContinuation ? 'border-l-0' : ''}`}>
                    <button onClick={() => handleToggleSlot(staff.id, currentDate, t)} className={`w-full h-14 flex flex-col items-center justify-center transition-all duration-200 overflow-hidden border-2 ${isContinuation ? 'rounded-r-xl border-l-0' : slot?.customerName ? 'rounded-l-xl border-r-0' : 'rounded-xl'} ${config.color}`}>
                      {!isContinuation && <span className="text-[8px] font-black uppercase opacity-50 tracking-tighter leading-none">{config.label || ''}</span>}
                      {slot?.customerName && !isContinuation && <span className="text-[10px] font-black truncate w-full px-1 text-center text-gray-900 mt-0.5">{slot.customerName}</span>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderWeekView = () => {
    const startOfWeek = getStartOfWeek(currentDate);
    const weekDays = getWeekDays(startOfWeek);
    const filteredStaff = selectedRole === 'ALL' ? staffList : staffList.filter(s => s.role === selectedRole);

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="sticky left-0 bg-gray-50 z-10 p-6 text-left w-48 border-r border-gray-200 shadow-md">
                <span className="text-xs font-black text-gray-500 uppercase tracking-widest">スタッフ</span>
              </th>
              {weekDays.map(day => (
                <th key={day.toISOString()} className={`p-4 text-center border-r border-gray-100 ${day.getDay() === 0 ? 'bg-rose-50/30' : day.getDay() === 6 ? 'bg-blue-50/30' : ''}`}>
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{['日', '月', '火', '水', '木', '金', '土'][day.getDay()]}</div>
                  <div className={`text-xl font-black mt-1 ${getFormattedDateKey(day) === getFormattedDateKey(new Date()) ? 'text-teal-600' : 'text-gray-900'}`}>{day.getDate()}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredStaff.map(staff => (
              <tr key={staff.id} className="group hover:bg-gray-50">
                <td className="sticky left-0 bg-white group-hover:bg-gray-50 z-10 p-6 border-r border-gray-200 shadow-md">
                  <div className="font-black text-gray-900">{staff.name}</div>
                  <div className="text-[10px] text-teal-600 font-bold mt-1 uppercase">{ROLE_CONFIG[staff.role].label.split(' ')[0]}</div>
                </td>
                {weekDays.map(day => {
                  const stats = getStaffDailyStats(staff.id, day);
                  return (
                    <td key={day.toISOString()} onClick={() => jumpToDate(day)} className="p-2 border-r border-gray-100 cursor-pointer hover:bg-teal-50 transition-colors">
                      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-col items-center">
                        <div className="text-[10px] font-black text-gray-400 mb-2 uppercase tracking-tighter">稼働時間</div>
                        <div className="text-lg font-black text-gray-900">
                          {stats.booked}<span className="text-[10px] text-gray-400 font-bold"> / {stats.total}h</span>
                        </div>
                        {stats.total > 0 && (
                          <div className="w-full bg-gray-100 h-1.5 rounded-full mt-3 overflow-hidden">
                            <div className="bg-teal-500 h-full rounded-full" style={{ width: `${(stats.booked / stats.total) * 100}%` }}></div>
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderMonthView = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const days = getMonthDays(year, month);
    const dayLabels = ['日', '月', '火', '水', '木', '金', '土'];

    return (
      <div className="p-8">
        <div className="grid grid-cols-7 gap-px bg-gray-200 border border-gray-200 rounded-3xl overflow-hidden shadow-2xl">
          {dayLabels.map(l => (
            <div key={l} className="bg-gray-50 p-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{l}</div>
          ))}
          {days.map((day, idx) => {
            const isCurrentMonth = day.getMonth() === month;
            const isToday = getFormattedDateKey(day) === getFormattedDateKey(new Date());
            const teamHours = getTeamDailyTotalHours(day);
            
            return (
              <div 
                key={idx} 
                onClick={() => jumpToDate(day)}
                className={`bg-white min-h-[140px] p-4 transition-all hover:bg-teal-50 cursor-pointer group flex flex-col justify-between ${!isCurrentMonth ? 'opacity-30 grayscale' : ''}`}
              >
                <div className={`text-xl font-black ${isToday ? 'text-teal-600 bg-teal-50 px-2 py-1 rounded-lg w-fit' : 'text-gray-900'}`}>
                  {day.getDate()}
                </div>
                {teamHours > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-teal-500 animate-pulse"></div>
                      <span className="text-[10px] font-black text-teal-600 uppercase tracking-widest">Total Booked</span>
                    </div>
                    <div className="text-2xl font-black text-gray-900 tracking-tighter">
                      {teamHours}<span className="text-xs text-gray-300 ml-1">h</span>
                    </div>
                  </div>
                )}
                {!teamHours && isCurrentMonth && (
                  <div className="text-[9px] font-black text-gray-200 uppercase tracking-widest">No Sessions</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 antialiased pb-24 md:pb-0 font-sans">
      {notification && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-full shadow-2xl text-white font-bold flex items-center gap-2 animate-fade-in-down ${notification.type === 'success' ? 'bg-teal-600' : notification.type === 'error' ? 'bg-rose-600' : 'bg-blue-600'}`}>
          <AlertCircle className="w-5 h-5" />
          {notification.message}
        </div>
      )}

      {bookingModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 animate-scale-up border border-white/20">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-black text-gray-900 flex items-center gap-2"><UserCheck className="text-teal-600" /> 予約登録 <span className="text-teal-600 bg-teal-50 px-2 py-0.5 rounded text-sm font-black">1時間枠</span></h3>
              <button onClick={() => setBookingModal(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X /></button>
            </div>
            <div className="flex items-center justify-between mb-6">
               <p className="text-xs font-black text-gray-400 uppercase tracking-widest">{bookingModal.time} 〜 {getNextSlotTime(getNextSlotTime(bookingModal.time) || '') || '??:??'}</p>
              <button onClick={handleCancelAvailability} className="flex items-center gap-1.5 text-rose-500 text-[10px] font-black uppercase tracking-widest hover:bg-rose-50 px-3 py-2 rounded-xl transition-all"><RotateCcw className="w-3.5 h-3.5" /> 対応可能を取り消す</button>
            </div>
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input type="text" placeholder="利用者名で検索..." className="w-full pl-10 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 outline-none font-bold transition-all" value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} autoFocus />
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2 mb-6 scrollbar-hide">
              {customers.filter(c => c.name.includes(customerSearch) || c.kana.includes(customerSearch)).map(c => (
                <button key={c.id} onClick={() => handleAssignCustomer(c.name)} className="w-full p-4 text-left border-2 border-transparent rounded-3xl hover:bg-teal-50 hover:border-teal-100 transition-all group flex items-center justify-between">
                  <div>
                    <div className="font-black group-hover:text-teal-700 text-lg">{c.name}</div>
                    <div className="text-[10px] text-gray-400 uppercase font-black tracking-widest">{c.kana}</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:translate-x-1 transition-transform" />
                </button>
              ))}
            </div>
            <button onClick={() => handleAssignCustomer(customerSearch || '名簿外利用者')} className="w-full py-4 border-2 border-dashed border-gray-200 text-gray-400 rounded-3xl font-black hover:bg-gray-50 transition-all">{customerSearch ? `"${customerSearch}" として登録` : '名簿外から登録'}</button>
          </div>
        </div>
      )}

      <header className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-teal-600 p-2.5 rounded-2xl text-white shadow-xl shadow-teal-100"><Activity className="w-6 h-6" /></div>
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tighter leading-none">TORIDE</h1>
              <p className="text-[10px] text-teal-600 font-black uppercase tracking-[0.2em] mt-1 opacity-70">Management System</p>
            </div>
          </div>
          <nav className="hidden md:flex bg-gray-100 p-1.5 rounded-2xl">
            {(['schedule', 'customers', 'dashboard', 'staff'] as ViewMode[]).map(v => (
              <button key={v} onClick={() => setCurrentView(v)} className={`px-6 py-2.5 text-sm font-black rounded-xl transition-all duration-300 ${currentView === v ? 'bg-white text-teal-700 shadow-lg shadow-gray-200' : 'text-gray-400 hover:text-gray-600'}`}>
                {v === 'schedule' ? 'シフト' : v === 'customers' ? '名簿' : v === 'dashboard' ? '分析' : 'スタッフ'}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
             <button onClick={() => setSettingsModal(true)} className="p-3 text-gray-400 hover:bg-gray-100 hover:text-teal-600 rounded-2xl transition-all"><Settings className="w-6 h-6" /></button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-10">
        {currentView === 'schedule' && (
          <div className="space-y-8 animate-scale-up">
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col xl:flex-row gap-8 justify-between items-center">
              <div className="flex items-center gap-6">
                <button onClick={() => { const d = new Date(currentDate); if (calendarMode === 'day') d.setDate(d.getDate()-1); if (calendarMode === 'week') d.setDate(d.getDate()-7); if (calendarMode === 'month') d.setMonth(d.getMonth()-1); setCurrentDate(d); }} className="p-3.5 hover:bg-gray-50 rounded-2xl border border-gray-100 shadow-sm transition-all active:scale-95"><ChevronLeft className="w-6 h-6 text-gray-400" /></button>
                <div className="text-center min-w-[200px]">
                  <h2 className="text-3xl font-black text-gray-900 tracking-tighter">{calendarMode === 'month' ? `${currentDate.getFullYear()}年 ${currentDate.getMonth()+1}月` : `${currentDate.getMonth()+1}月${currentDate.getDate()}日`}</h2>
                  <p className="text-xs text-teal-600 font-black uppercase tracking-[0.3em] mt-1 opacity-50">{calendarMode} View</p>
                </div>
                <button onClick={() => { const d = new Date(currentDate); if (calendarMode === 'day') d.setDate(d.getDate()+1); if (calendarMode === 'week') d.setDate(d.getDate()+7); if (calendarMode === 'month') d.setMonth(d.getMonth()+1); setCurrentDate(d); }} className="p-3.5 hover:bg-gray-50 rounded-2xl border border-gray-100 shadow-sm transition-all active:scale-95"><ChevronRight className="w-6 h-6 text-gray-400" /></button>
              </div>
              <div className="flex bg-gray-100/80 p-1.5 rounded-[1.5rem] border border-gray-200">
                {(['day', 'week', 'month'] as CalendarMode[]).map(m => (
                  <button key={m} onClick={() => setCalendarMode(m)} className={`px-10 py-3 text-xs font-black rounded-2xl transition-all duration-300 ${calendarMode === m ? 'bg-white text-teal-700 shadow-xl shadow-gray-200' : 'text-gray-400 hover:text-gray-500'}`}>{m === 'day' ? '日' : m === 'week' ? '週' : '月'}</button>
                ))}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-2 xl:pb-0 scrollbar-hide">
                <button onClick={() => setSelectedRole('ALL')} className={`px-5 py-3 rounded-2xl text-[10px] font-black whitespace-nowrap transition-all border-2 ${selectedRole === 'ALL' ? 'bg-gray-900 border-gray-900 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-400 hover:border-teal-200'}`}>ALL</button>
                {Object.values(StaffRole).map(r => (
                  <button key={r} onClick={() => setSelectedRole(r)} className={`px-5 py-3 rounded-2xl text-[10px] font-black whitespace-nowrap transition-all border-2 ${selectedRole === r ? 'bg-teal-600 border-teal-600 text-white shadow-lg shadow-teal-100' : 'bg-white border-gray-100 text-gray-400 hover:border-teal-200'}`}>{r}</button>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-[3rem] shadow-2xl shadow-gray-100 border border-gray-100 overflow-hidden min-h-[600px]">
              {calendarMode === 'day' && renderDayView()}
              {calendarMode === 'week' && renderWeekView()}
              {calendarMode === 'month' && renderMonthView()}
            </div>
          </div>
        )}

        {currentView === 'dashboard' && (
          <div className="space-y-16 animate-scale-up">
            <section>
              <div className="flex items-end justify-between mb-10">
                <div>
                  <h2 className="text-4xl font-black text-gray-900 tracking-tighter flex items-center gap-4">事業分析 <span className="text-teal-600 text-xl font-black bg-teal-50 px-4 py-1.5 rounded-2xl">{currentDate.getMonth()+1}月期</span></h2>
                  <p className="text-gray-400 font-bold mt-2">1時間単位での集計（2スロット = 1時間）</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-white p-10 rounded-[3rem] shadow-xl shadow-gray-100 border border-gray-50 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-[0.03] transform rotate-12"><Clock className="w-32 h-32" /></div>
                  <p className="text-xs font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">総提供実績</p>
                  <div className="text-7xl font-black text-gray-900 tracking-tighter">{dashboardAnalysis.totalHours}<span className="text-2xl ml-2 text-teal-600">h</span></div>
                </div>
                <div className="bg-white p-10 rounded-[3rem] shadow-xl shadow-gray-100 border border-gray-50 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-[0.03] transform -rotate-12"><TrendingUp className="w-32 h-32" /></div>
                  <p className="text-xs font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">稼働率</p>
                  <div className="text-7xl font-black text-rose-600 tracking-tighter">
                    {dashboardAnalysis.capacity > 0 ? Math.round((dashboardAnalysis.totalHours / dashboardAnalysis.capacity) * 100) : 0}<span className="text-2xl ml-2 text-gray-300">%</span>
                  </div>
                </div>
                <div className="bg-white p-10 rounded-[3rem] shadow-xl shadow-gray-100 border border-gray-50 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-[0.03]"><Users className="w-32 h-32" /></div>
                  <p className="text-xs font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">アクティブ顧客</p>
                  <div className="text-7xl font-black text-teal-600 tracking-tighter">{dashboardAnalysis.uniqueCustomers}<span className="text-2xl ml-2 text-gray-300">名</span></div>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-3xl font-black mb-8 flex items-center gap-4 tracking-tighter"><TrendingUp className="text-teal-600" /> スタッフ別実績 <span className="text-sm font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-xl">単位: 時間(h)</span></h2>
              <div className="bg-white rounded-[3rem] shadow-2xl shadow-gray-100 border border-gray-50 overflow-hidden">
                 <table className="w-full">
                    <thead className="bg-gray-50/50 border-b border-gray-100">
                      <tr>
                        <th className="p-8 text-left text-xs font-black text-gray-400 uppercase tracking-[0.2em]">氏名</th>
                        <th className="p-8 text-center text-xs font-black text-gray-400 uppercase tracking-[0.2em]">提供枠</th>
                        <th className="p-8 text-center text-xs font-black text-gray-400 uppercase tracking-[0.2em]">予約実績</th>
                        <th className="p-8 text-left text-xs font-black text-gray-400 uppercase tracking-[0.2em]">稼働率</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {dashboardAnalysis.staffStats.map(s => {
                         const occupancy = s.total > 0 ? Math.round((s.booked / s.total) * 100) : 0;
                         return (
                           <tr key={s.id} className="hover:bg-gray-50/80 transition-all">
                             <td className="p-8">
                               <div className="font-black text-gray-900 text-lg">{s.name}</div>
                               <div className="text-[10px] font-black text-teal-600 uppercase tracking-widest">{ROLE_CONFIG[s.role].label}</div>
                             </td>
                             <td className="p-8 text-center font-black text-xl text-gray-400">{s.total}h</td>
                             <td className="p-8 text-center font-black text-xl text-gray-900">{s.booked}h</td>
                             <td className="p-8">
                               <div className="flex items-center gap-6">
                                  <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden">
                                     <div className="bg-teal-600 h-full rounded-full transition-all duration-1000" style={{ width: `${occupancy}%` }}></div>
                                  </div>
                                  <span className="text-lg font-black text-gray-900 w-12">{occupancy}%</span>
                               </div>
                             </td>
                           </tr>
                         );
                      })}
                    </tbody>
                 </table>
              </div>
            </section>
          </div>
        )}

        {currentView === 'customers' && (
          <div className="max-w-6xl mx-auto space-y-12 animate-scale-up">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-4">
                <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-gray-100 border border-gray-50 p-8 sticky top-28">
                  <h2 className="text-2xl font-black mb-8 flex items-center gap-3 tracking-tighter text-gray-900"><UserPlus className="text-teal-600 w-7 h-7" /> 利用者登録</h2>
                  <form onSubmit={e => {
                    e.preventDefault();
                    if (!newCustomer.name) return;
                    const newC: Customer = { id: Date.now(), ...newCustomer } as Customer;
                    setCustomers([...customers, newC]);
                    setNewCustomer({ name: '', kana: '', phone: '', memo: '', gender: 'male', age: 70, contractStatus: 'prospective' });
                    showNotification(`${newC.name} 様を登録しました`);
                  }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-[0.2em]">氏名 (必須)</label>
                        <input type="text" required value={newCustomer.name} onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} className="w-full px-5 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-black text-lg focus:ring-4 focus:ring-teal-50" placeholder="山田 太郎" />
                      </div>
                      <div className="col-span-2">
                        <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-[0.2em]">フリガナ</label>
                        <input type="text" value={newCustomer.kana} onChange={e => setNewCustomer({...newCustomer, kana: e.target.value})} className="w-full px-5 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-black focus:ring-4 focus:ring-teal-50" placeholder="ヤマダ タロウ" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-[0.2em]">性別</label>
                        <div className="flex bg-gray-50 p-1 rounded-xl gap-1">
                          {(['male', 'female', 'other'] as const).map(g => (
                            <button key={g} type="button" onClick={() => setNewCustomer({...newCustomer, gender: g})} className={`flex-1 py-2 text-[10px] font-black rounded-lg transition-all ${newCustomer.gender === g ? 'bg-white text-teal-600 shadow-sm' : 'text-gray-400'}`}>
                              {g === 'male' ? '男' : g === 'female' ? '女' : '他'}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-[0.2em]">年齢</label>
                        <input type="number" value={newCustomer.age} onChange={e => setNewCustomer({...newCustomer, age: parseInt(e.target.value)})} className="w-full px-5 py-2.5 bg-gray-50 border border-gray-100 rounded-xl outline-none font-black text-sm" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-[0.2em]">成約状況</label>
                      <div className="grid grid-cols-2 gap-1">
                        {(['prospective', 'contracted', 'ongoing', 'terminated'] as ContractStatus[]).map(s => (
                          <button key={s} type="button" onClick={() => setNewCustomer({...newCustomer, contractStatus: s})} className={`py-2 text-[10px] font-black rounded-xl border-2 transition-all ${newCustomer.contractStatus === s ? 'bg-teal-600 border-teal-600 text-white' : 'bg-white border-gray-50 text-gray-400'}`}>
                            {CONTRACT_LABELS[s].label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-[0.2em]">担当者</label>
                      <select value={newCustomer.assignedStaffId} onChange={e => setNewCustomer({...newCustomer, assignedStaffId: parseInt(e.target.value)})} className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none font-black text-sm">
                        <option value="">未設定</option>
                        {staffList.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-[0.2em]">連絡先</label>
                      <input type="text" value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} className="w-full px-5 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-black" placeholder="090-0000-0000" />
                    </div>
                    <button type="submit" className="w-full py-5 bg-gray-900 text-white rounded-[1.5rem] font-black hover:bg-gray-800 transition-all flex items-center justify-center gap-2 mt-4 shadow-xl shadow-gray-200">
                      <Plus className="w-6 h-6" /> 登録を確定する
                    </button>
                  </form>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-8">
                <div className="bg-white p-6 rounded-[2.5rem] shadow-2xl shadow-gray-100 border border-gray-100 flex flex-col sm:flex-row items-center gap-4 group">
                  <div className="relative flex-1 w-full">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6 group-focus-within:text-teal-500" />
                    <input type="text" placeholder="利用者名・カナ・電話番号を検索..." className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-[1.75rem] outline-none font-black text-lg focus:bg-white focus:border-teal-200 transition-all" value={directorySearch} onChange={e => setDirectorySearch(e.target.value)} />
                  </div>
                  <div className="hidden sm:flex items-center gap-3 px-6 py-5 bg-teal-50 border border-teal-100 rounded-[1.75rem] text-teal-700 font-black text-sm whitespace-nowrap">
                    <Filter className="w-5 h-5" /> <span>{filteredCustomers.length} 件</span>
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredCustomers.length > 0 ? filteredCustomers.map(c => (
                    <div key={c.id} className="bg-white p-8 border-2 border-transparent rounded-[3rem] shadow-xl shadow-gray-100 hover:border-teal-200 transition-all group animate-scale-up">
                      <div className="flex flex-col sm:flex-row items-center gap-8">
                        <div className="w-24 h-24 shrink-0 rounded-[2.5rem] bg-gradient-to-br from-teal-50 to-teal-100 text-teal-600 flex flex-col items-center justify-center font-black shadow-inner group-hover:from-teal-500 group-hover:to-teal-600 group-hover:text-white transition-all">
                          <span className="text-4xl leading-none">{c.name[0]}</span>
                          <span className="text-[10px] mt-1 opacity-60">{c.gender === 'male' ? '男性' : c.gender === 'female' ? '女性' : '他'}</span>
                        </div>
                        <div className="flex-1 w-full">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
                            <h3 className="text-3xl font-black text-gray-900 truncate">{c.name}</h3>
                            <div className={`w-fit px-3 py-1 rounded-full text-[10px] font-black border uppercase tracking-widest ${c.contractStatus ? CONTRACT_LABELS[c.contractStatus].color : 'bg-gray-100 text-gray-400 border-gray-100'}`}>
                              {c.contractStatus ? CONTRACT_LABELS[c.contractStatus].label : '未設定'}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <div className="flex items-center gap-2 text-gray-400 font-black text-[10px] uppercase tracking-widest">
                               <UserRound className="w-4 h-4" /> {c.age || '--'}歳
                            </div>
                            <div className="flex items-center gap-2 text-gray-400 font-black text-[10px] uppercase tracking-widest truncate">
                               <Briefcase className="w-4 h-4" /> {staffList.find(s => s.id === c.assignedStaffId)?.name || '担当未定'}
                            </div>
                            <div className="flex items-center gap-2 text-gray-400 font-black text-[10px] uppercase tracking-widest col-span-2">
                               <ShieldCheck className="w-4 h-4" /> {c.phone || '番号なし'}
                            </div>
                          </div>
                          <div className="mt-3 text-[10px] font-black text-gray-300 uppercase tracking-widest">{c.kana || 'フリガナ未登録'}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => { if(window.confirm(`${c.name} 様を削除しますか？`)) { setCustomers(customers.filter(cu => cu.id !== c.id)); showNotification('削除しました', 'info'); } }} className="p-4 text-gray-200 hover:text-rose-500 hover:bg-rose-50 rounded-2xl opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-7 h-7" /></button>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="py-32 flex flex-col items-center justify-center bg-white rounded-[4rem] border-2 border-dashed border-gray-100">
                      <UserX className="w-16 h-16 text-gray-200 mb-6" />
                      <p className="text-gray-400 font-black text-2xl tracking-tight">{directorySearch ? `"${directorySearch}" に一致する利用者は見つかりませんでした` : '登録されている利用者がいません'}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {currentView === 'staff' && (
           <div className="max-w-4xl mx-auto space-y-12 animate-scale-up">
             <div className="bg-white rounded-[3rem] shadow-2xl shadow-gray-100 border border-gray-50 p-10">
               <h2 className="text-3xl font-black mb-10 tracking-tighter text-gray-900 flex items-center gap-3"><Users className="text-teal-600" /> スタッフ登録</h2>
               <form onSubmit={e => { e.preventDefault(); setStaffList([...staffList, { id: Date.now(), ...newStaff }]); setNewStaff({ name: '', role: StaffRole.PT }); showNotification('スタッフを登録しました'); }} className="space-y-8">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div>
                     <label className="text-[10px] font-black text-gray-400 mb-2 block uppercase tracking-[0.2em]">名前</label>
                     <input type="text" required value={newStaff.name} onChange={e => setNewStaff({...newStaff, name: e.target.value})} className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-black text-xl focus:ring-4 focus:ring-teal-50" />
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-gray-400 mb-2 block uppercase tracking-[0.2em]">職種</label>
                     <select value={newStaff.role} onChange={e => setNewStaff({...newStaff, role: e.target.value as StaffRole})} className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-black text-xl cursor-pointer">
                       {Object.entries(StaffRole).map(([k, v]) => <option key={k} value={v}>{v}</option>)}
                     </select>
                   </div>
                 </div>
                 <button type="submit" className="w-full py-5 bg-gray-900 text-white rounded-[1.5rem] font-black hover:bg-gray-800 transition-all flex items-center justify-center gap-3 shadow-xl shadow-gray-200"><Plus className="w-7 h-7" /> 追加する</button>
               </form>
             </div>
             
             <div className="grid grid-cols-1 gap-4">
                {staffList.map(s => {
                  const stats = dashboardAnalysis.staffStats.find(st => st.id === s.id);
                  const occupancy = stats && stats.total > 0 ? Math.round((stats.booked / stats.total) * 100) : 0;
                  return (
                    <div key={s.id} className="bg-white p-8 rounded-[3rem] border border-gray-50 shadow-xl shadow-gray-100 hover:shadow-2xl transition-all group flex flex-col sm:flex-row sm:items-center justify-between gap-8">
                      <div className="flex items-center gap-6">
                        <div className="w-20 h-20 rounded-[2rem] bg-gray-100 text-gray-400 flex items-center justify-center font-black text-3xl group-hover:bg-teal-600 group-hover:text-white transition-all shadow-inner">
                          {s.name[0]}
                        </div>
                        <div>
                          <div className="font-black text-gray-900 text-2xl tracking-tighter leading-none mb-2">{s.name}</div>
                          <div className={`px-3 py-1 rounded-full text-[10px] font-black border uppercase tracking-widest w-fit ${ROLE_CONFIG[s.role].color} ${ROLE_CONFIG[s.role].border}`}>
                            {ROLE_CONFIG[s.role].label}
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 max-w-sm">
                        <div className="flex items-center justify-between mb-2 px-1">
                          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Clock className="w-3 h-3" /> 今月の稼働率</span>
                          <span className="text-sm font-black text-gray-900">{occupancy}%</span>
                        </div>
                        <div className="bg-gray-100 h-2 rounded-full overflow-hidden mb-3">
                           <div className="bg-teal-600 h-full rounded-full transition-all duration-1000" style={{ width: `${occupancy}%` }}></div>
                        </div>
                        <div className="flex items-center gap-6 px-1">
                          <div className="flex flex-col">
                            <span className="text-[8px] font-black text-gray-300 uppercase tracking-widest mb-0.5">提供時間</span>
                            <span className="text-sm font-black text-gray-500">{stats?.total || 0}h</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[8px] font-black text-gray-300 uppercase tracking-widest mb-0.5">予約済み</span>
                            <span className="text-sm font-black text-teal-600">{stats?.booked || 0}h</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end">
                        <button onClick={() => { if(window.confirm(`${s.name} を削除しますか？`)) setStaffList(staffList.filter(st => st.id !== s.id)) }} className="p-5 text-gray-200 hover:text-rose-500 hover:bg-rose-50 rounded-2xl opacity-0 group-hover:opacity-100 transition-all active:scale-95">
                          <Trash2 className="w-7 h-7" />
                        </button>
                      </div>
                    </div>
                  );
                })}
             </div>
           </div>
        )}
      </main>

      <nav className="md:hidden fixed bottom-8 left-6 right-6 bg-gray-900/95 backdrop-blur-md text-white rounded-[2rem] p-3 flex justify-around z-50 shadow-2xl border border-white/10">
        {(['schedule', 'customers', 'dashboard', 'staff'] as ViewMode[]).map(v => (
          <button key={v} onClick={() => setCurrentView(v)} className={`flex-1 flex flex-col items-center gap-1.5 p-4 transition-all duration-300 rounded-[1.5rem] ${currentView === v ? 'bg-teal-600 shadow-xl' : 'text-gray-500'}`}>
            {v === 'schedule' ? <CalendarIcon className="w-6 h-6" /> : v === 'customers' ? <Contact className="w-6 h-6" /> : v === 'dashboard' ? <BarChart3 className="w-6 h-6" /> : <Users className="w-6 h-6" />}
            <span className="text-[10px] font-black uppercase tracking-widest">{v === 'schedule' ? 'シフト' : v === 'customers' ? '名簿' : v === 'dashboard' ? '分析' : 'スタッフ'}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
