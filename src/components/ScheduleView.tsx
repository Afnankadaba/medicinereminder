import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  X, 
  AlertOctagon, 
  Pill, 
  Layers, 
  Droplet, 
  Activity, 
  Sparkles, 
  Clock, 
  RefreshCw, 
  Zap, 
  TrendingUp, 
  Package,
  CalendarDays
} from 'lucide-react';
import { Medicine, DoseHistoryItem } from '../types';
import { getDoseSlotsForDate, DoseSlot, calculateStreak } from '../utils/compliance';
import { getColorTheme } from '../utils/visuals';

interface ScheduleViewProps {
  medicines: Medicine[];
  history: DoseHistoryItem[];
  currentTime: Date;
  activeProfileId: string;
  onMarkTaken: (medicineId: string, time: string, dateStr: string) => void;
  onMarkSkipped: (medicineId: string, time: string, dateStr: string) => void;
  onSnooze: (medicineId: string, time: string, dateStr: string, minutes: number) => void;
  onTriggerAddMedicine: () => void;
  onRefill: (medicineId: string) => void;
}

export default function ScheduleView({
  medicines,
  history,
  currentTime,
  activeProfileId,
  onMarkTaken,
  onMarkSkipped,
  onSnooze,
  onTriggerAddMedicine,
  onRefill
}: ScheduleViewProps) {
  // Local state for selected date
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date(currentTime).toISOString().split('T')[0];
  });

  const getDayLabel = (dateString: string) => {
    const todayStr = new Date(currentTime).toISOString().split('T')[0];
    const yesterday = new Date(currentTime);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    
    const tomorrow = new Date(currentTime);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    if (dateString === todayStr) return "Today's Schedule";
    if (dateString === yesterdayStr) return "Yesterday's Schedule";
    if (dateString === tomorrowStr) return "Tomorrow's Schedule";

    const d = new Date(dateString + 'T00:00:00');
    return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  };

  const handlePrevDay = () => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const jumpToToday = () => {
    setSelectedDate(new Date(currentTime).toISOString().split('T')[0]);
  };

  // Profile-specific medicines and history logs
  const profileMedicines = useMemo(() => medicines.filter(m => m.profileId === activeProfileId), [medicines, activeProfileId]);
  const profileHistory = useMemo(() => history.filter(h => h.profileId === activeProfileId), [history, activeProfileId]);

  // Current selected day slots
  const slots = getDoseSlotsForDate(selectedDate, profileMedicines, profileHistory, currentTime);

  // --- Dynamic Dashboard computations ---

  // 1. Current Active Streak
  const activeStreak = useMemo(() => {
    return calculateStreak(profileMedicines, profileHistory, currentTime);
  }, [profileMedicines, profileHistory, currentTime]);

  // 2. 30-Day Heatmap array
  const last30DaysHeatmap = useMemo(() => {
    const data = [];
    const today = new Date(currentTime);
    
    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      const daySlots = getDoseSlotsForDate(dateStr, profileMedicines, profileHistory, currentTime);
      const scheduledCount = daySlots.length;
      
      let adherence = 0;
      let status: 'empty' | 'perfect' | 'good' | 'poor' | 'zero' = 'empty';
      
      if (scheduledCount > 0) {
        const taken = daySlots.filter(s => s.status === 'taken').length;
        adherence = Math.round((taken / scheduledCount) * 100);
        
        if (adherence === 100) status = 'perfect';
        else if (adherence >= 70) status = 'good';
        else if (adherence > 0) status = 'poor';
        else status = 'zero';
      }
      
      data.push({
        dateStr,
        dayNum: d.getDate(),
        monthLabel: d.toLocaleDateString(undefined, { month: 'short' }),
        scheduledCount,
        adherence,
        status,
        dayOfWeek: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        slots: daySlots
      });
    }
    return data;
  }, [profileMedicines, profileHistory, currentTime]);

  // 3. Overall compliance (average over last 30 days of active doses)
  const overallAdherence = useMemo(() => {
    let totalScheduled = 0;
    let totalTaken = 0;
    
    last30DaysHeatmap.forEach(day => {
      day.slots.forEach(slot => {
        if (slot.scheduledDateTime.getTime() < currentTime.getTime()) {
          totalScheduled++;
          if (slot.status === 'taken') {
            totalTaken++;
          }
        }
      });
    });
    
    if (totalScheduled === 0) return 100;
    return Math.round((totalTaken / totalScheduled) * 100);
  }, [last30DaysHeatmap, currentTime]);

  // Only active medicines that are low in stock
  const lowStockMedicines = useMemo(() => {
    return profileMedicines.filter(m => m.active && m.currentCount <= m.lowStockThreshold);
  }, [profileMedicines]);

  const getDoseIcon = (type: string, className = "w-5 h-5") => {
    switch (type) {
      case 'pill': return <Pill className={className} />;
      case 'tablet': return <Layers className={className} />;
      case 'liquid': return <Droplet className={className} />;
      case 'injection': return <Activity className={className} />;
      case 'other': return <Sparkles className={className} />;
      default: return <Pill className={className} />;
    }
  };

  const getHeatmapColorClass = (status: string) => {
    switch (status) {
      case 'perfect': return 'bg-emerald-500 border-emerald-400 text-white hover:scale-105';
      case 'good': return 'bg-emerald-200 border-emerald-300 text-emerald-800 hover:scale-105';
      case 'poor': return 'bg-amber-400 border-amber-300 text-amber-950 hover:scale-105';
      case 'zero': return 'bg-rose-500 border-rose-400 text-white hover:scale-105';
      default: return 'bg-slate-50 dark:bg-slate-850 border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-600';
    }
  };

  const renderStatusBadge = (slot: DoseSlot) => {
    if (slot.status === 'taken') {
      return (
        <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/50">
          <Check className="w-3 h-3" /> Taken
        </span>
      );
    }
    if (slot.status === 'skipped') {
      return (
        <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-205">
          <X className="w-3 h-3" /> Skipped
        </span>
      );
    }
    if (slot.status === 'snoozed') {
      return (
        <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400 border border-violet-200 animate-pulse">
          <Clock className="w-3 h-3" /> Snoozed
        </span>
      );
    }

    const isOverdue = slot.status === 'missed' && selectedDate === new Date(currentTime).toISOString().split('T')[0];
    if (isOverdue) {
      return (
        <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-red-200 animate-pulse-border">
          <AlertOctagon className="w-3 h-3" /> Overdue
        </span>
      );
    }

    if (slot.status === 'missed') {
      return (
        <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 border border-red-200">
          <AlertOctagon className="w-3 h-3" /> Missed
        </span>
      );
    }

    return (
      <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 border border-blue-100">
        Upcoming
      </span>
    );
  };

  const getFormattedTime = (timeStr: string) => {
    const [hour, min] = timeStr.split(':').map(Number);
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;
    const displayMin = min < 10 ? `0${min}` : min;
    return `${displayHour}:${displayMin} ${suffix}`;
  };

  return (
    <div className="space-y-6">
      
      {/* 2. TOP DATE CONTROLLER SLIDER */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <button
          onClick={handlePrevDay}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-705 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Previous Day"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center gap-1 text-center">
          <span className="font-extrabold text-slate-800 dark:text-slate-150 text-base sm:text-lg tracking-tight leading-none">
            {getDayLabel(selectedDate)}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-450 dark:text-slate-500 font-medium font-mono">
              {new Date(selectedDate + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
            {selectedDate !== new Date(currentTime).toISOString().split('T')[0] && (
              <button
                onClick={jumpToToday}
                className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
              >
                Snap to Today
              </button>
            )}
          </div>
        </div>

        <button
          onClick={handleNextDay}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-705 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Next Day"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* 3. DENSE HIGH-DENSITY DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: TODAY'S DOSE TIMELINE (col-span-12 lg:col-span-4) */}
        <div className="col-span-12 lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col h-full min-h-[500px]">
          <div className="p-4 border-b border-slate-100 dark:border-slate-850 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-sm tracking-tight uppercase">
              <Clock className="w-4 h-4 text-blue-600" />
              Daily Doses
            </h3>
            <span className="text-[10px] font-mono bg-slate-50 dark:bg-slate-950 text-slate-500 px-2 py-0.5 rounded-md font-bold">
              {slots.length} Total slots
            </span>
          </div>

          <div className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[600px] hover:scrollbar-thumb-slate-350">
            {slots.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                <div className="relative w-28 h-28 flex items-center justify-center bg-blue-500/5 dark:bg-blue-500/10 rounded-full">
                  <Pill className="w-12 h-12 text-blue-600/30" />
                  <div className="absolute top-1 right-1 p-1 rounded-full bg-emerald-500 text-white animate-bounce">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="space-y-1 max-w-xs">
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">No Reminders Today</h4>
                  <p className="text-[11px] text-slate-500">
                    There are no medicines scheduled for this profile. Use Cabinet to add or activate ones.
                  </p>
                </div>
                <button
                  onClick={onTriggerAddMedicine}
                  className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-705 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Add Medicine
                </button>
              </div>
            ) : (
              <div className="space-y-3 relative pl-3 border-l border-slate-150 dark:border-slate-800">
                {slots.map((slot) => {
                  const med = medicines.find(m => m.id === slot.medicineId);
                  const colorTheme = getColorTheme(slot.colorTag);
                  const isOverdue = slot.status === 'missed' && selectedDate === new Date(currentTime).toISOString().split('T')[0];
                  const isLowStock = med && med.currentCount <= med.lowStockThreshold;

                  return (
                    <div 
                      key={slot.id} 
                      className={`relative pl-5 pb-1 flex flex-col group/item transition-all ${
                        isOverdue ? 'animate-pulse-border' : ''
                      }`}
                    >
                      {/* Timeline dot custom connector */}
                      <div className={`absolute -left-[18.5px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 z-10 transition-colors ${
                        slot.status === 'taken' 
                          ? 'bg-emerald-500' 
                          : slot.status === 'skipped'
                          ? 'bg-slate-400'
                          : slot.status === 'snoozed'
                          ? 'bg-violet-500'
                          : isOverdue
                          ? 'bg-red-500'
                          : 'bg-blue-500'
                      }`} />

                      <span className="text-[10px] font-bold font-mono text-slate-400 dark:text-slate-500 group-hover/item:text-slate-650 transition-colors">
                        {getFormattedTime(slot.scheduledTime)}
                      </span>

                      <div className={`border rounded-xl p-3 mt-1.5 transition-all ${
                        isOverdue 
                        ? 'border-red-200 bg-red-50/50 dark:bg-red-950/10' 
                        : 'border-slate-150 bg-slate-50/50 dark:bg-slate-950/10 hover:bg-slate-50 dark:hover:bg-slate-950 dark:border-slate-800'
                      }`}>
                        
                        {/* Header Title Info */}
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <h4 className="text-xs font-extrabold text-slate-850 dark:text-slate-100 tracking-tight flex items-center gap-1">
                              {slot.medicineName}
                            </h4>
                            <p className="text-[10px] text-slate-500 font-medium">
                              {slot.dosage} • {slot.type}
                            </p>
                          </div>
                          {renderStatusBadge(slot)}
                        </div>

                        {med?.notes && (
                          <p className="text-[10px] text-slate-550 dark:text-slate-400 bg-white/70 dark:bg-slate-900/60 p-1.5 rounded border border-slate-100 dark:border-slate-800/80 mt-2 italic">
                            💡 {med.notes}
                          </p>
                        )}

                        {/* Refill notice nested inside card */}
                        {med && (
                          <div className="mt-2 flex items-center justify-between text-[9px] uppercase font-bold tracking-wider pt-1.5 border-t border-slate-100/50 dark:border-slate-800/40">
                            {isLowStock ? (
                              <span className="text-red-500 animate-pulse flex items-center gap-1">
                                Low Stock: {med.currentCount} left
                              </span>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500">
                                Stock: {med.currentCount} doses
                              </span>
                            )}
                            {isLowStock && (
                              <button
                                onClick={() => onRefill(med.id)}
                                className="text-blue-600 dark:text-blue-400 hover:underline hover:scale-105 transition-transform"
                              >
                                Refill
                              </button>
                            )}
                          </div>
                        )}

                        {/* Quick action buttons if still active/upcoming/missed/snoozed */}
                        {(slot.status === 'upcoming' || slot.status === 'missed' || slot.status === 'snoozed') && (
                          <div className="mt-3 flex items-center gap-1.5 justify-end">
                            <button
                              onClick={() => onMarkSkipped(slot.medicineId, slot.scheduledTime, selectedDate)}
                              className="px-2 py-1 text-[10px] font-bold text-slate-600 bg-white hover:bg-slate-105 border border-slate-205 dark:bg-slate-900 dark:text-slate-350 dark:border-slate-800 rounded-lg transition-all cursor-pointer"
                              title="Skip Dose"
                            >
                              Skip
                            </button>

                            {/* Clock Snooze selector */}
                            <div className="relative group/pop">
                              <button
                                className="px-2 py-1 text-[10px] font-bold text-slate-600 bg-white hover:bg-slate-105 border border-slate-205 dark:bg-slate-900 dark:text-slate-350 dark:border-slate-800 rounded-lg transition-all cursor-pointer"
                                title="Snooze Reminder"
                              >
                                Snooze
                              </button>
                              <div className="absolute right-0 bottom-full z-20 hidden group-hover/pop:flex flex-col bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-lg shadow-md p-1 min-w-[70px] gap-0.5 animate-in fade-in slide-in-from-bottom-1 duration-100">
                                <button
                                  onClick={() => onSnooze(slot.medicineId, slot.scheduledTime, selectedDate, 5)}
                                  className="text-center text-[10px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 p-1 rounded text-slate-700 dark:text-slate-300"
                                >
                                  5 min
                                </button>
                                <button
                                  onClick={() => onSnooze(slot.medicineId, slot.scheduledTime, selectedDate, 10)}
                                  className="text-center text-[10px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 p-1 rounded text-slate-700 dark:text-slate-300"
                                >
                                  10 min
                                </button>
                                <button
                                  onClick={() => onSnooze(slot.medicineId, slot.scheduledTime, selectedDate, 15)}
                                  className="text-center text-[10px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 p-1 rounded text-slate-700 dark:text-slate-300"
                                >
                                  15 min
                                </button>
                              </div>
                            </div>

                            <button
                              onClick={() => onMarkTaken(slot.medicineId, slot.scheduledTime, selectedDate)}
                              className="px-2.5 py-1 text-[10px] font-extrabold bg-blue-600 hover:bg-blue-705 text-white rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              <span>Take Now</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: STATS AND ADHERENCE HEATMAP AND INVENTORY (col-span-12 lg:col-span-8) */}
        <div className="col-span-12 lg:col-span-7 space-y-6">
          
          {/* TOP THREE STATS ROWS */}
          <div className="grid grid-cols-3 gap-4">
            
            {/* STREAK */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                  Streak
                </p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight font-sans">
                    {activeStreak}
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600">
                    Days
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500 animate-pulse" />
                <span className="text-[9px] font-bold text-slate-400 capitalize">
                  Keep it glowing!
                </span>
              </div>
            </div>

            {/* OVERALL RATE */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                  Compliance
                </p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight font-sans">
                    {overallAdherence}%
                  </span>
                </div>
              </div>
              <div className="mt-3 h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-600 rounded-full transition-all" 
                  style={{ width: `${overallAdherence}%` }}
                />
              </div>
            </div>

            {/* REFILL ALERTS ROW */}
            <div className={`p-4 rounded-2xl border shadow-xs flex flex-col justify-between transition-colors ${
              lowStockMedicines.length > 0 
                ? 'bg-red-50/40 border-red-200 dark:bg-red-950/10 dark:border-red-900/60' 
                : 'bg-white dark:bg-slate-900 border-slate-150 dark:border-slate-800'
            }`}>
              <div>
                <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                  Refill Needed
                </p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className={`text-2xl font-black tracking-tight font-sans ${
                    lowStockMedicines.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'
                  }`}>
                    {lowStockMedicines.length}
                  </span>
                  <span className="text-[9px] font-bold text-slate-450 dark:text-slate-500">
                    Medicines
                  </span>
                </div>
              </div>
              <p className="text-[9px] text-slate-400 truncate pt-1">
                {lowStockMedicines.length > 0 
                  ? `${lowStockMedicines[0].name} is low` 
                  : "All stocks fully loaded"
                }
              </p>
            </div>
          </div>

          {/* DYNAMIC COMPLIANCE CALENDAR HEATMAP */}
          <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="space-y-0.5">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm tracking-tight flex items-center gap-1.5 uppercase">
                  <CalendarDays className="w-4 h-4 text-emerald-500" />
                  Compliance Tracker
                </h3>
                <p className="text-[10px] text-slate-550 dark:text-slate-400">
                  Last 28 days of drug adherence record
                </p>
              </div>
              
              {/* Legends */}
              <div className="flex items-center gap-3 self-start sm:self-center flex-wrap">
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded bg-emerald-500" />
                  <span className="text-[9px] text-slate-500 font-bold">100%</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded bg-amber-400" />
                  <span className="text-[9px] text-slate-500 font-bold">Partial</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded bg-rose-500" />
                  <span className="text-[9px] text-slate-500 font-bold">0%</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded bg-slate-100 dark:bg-slate-800" />
                  <span className="text-[9px] text-slate-500 font-bold">None</span>
                </div>
              </div>
            </div>

            {/* Visual Heatmap blocks */}
            <div className="grid grid-cols-7 gap-2.5 max-w-[420px] mx-auto w-full pt-1">
              {/* Write Header labels for days */}
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                <div key={day} className="text-center text-[9px] text-slate-400 dark:text-slate-500 font-extrabold uppercase select-none">
                  {day}
                </div>
              ))}

              {last30DaysHeatmap.map((day) => (
                <div
                  key={day.dateStr}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center border text-[10px] font-bold select-none cursor-default transition-all relative group/day ${getHeatmapColorClass(day.status)}`}
                >
                  <span>{day.dayNum}</span>
                  
                  {/* Tooltip detail overlay block */}
                  <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 z-30 pointer-events-none hidden group-hover/day:flex flex-col bg-slate-900 border border-slate-750 text-white rounded-lg p-2 text-[9px] leading-tight min-w-[124px] shadow-lg animate-in fade-in duration-100 whitespace-nowrap">
                    <p className="font-extrabold">{day.monthLabel} {day.dayNum}</p>
                    <p className="text-slate-350">{day.scheduledCount <= 0 ? 'No doses scheduled' : `${day.adherence}% taken (${day.slots.filter(s => s.status === 'taken').length}/${day.scheduledCount})`}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* BOTTOM INVENTORY STATUS & QUICK REFILL TRACKER */}
          <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="font-bold text-slate-800 dark:text-slate-105 text-sm mb-4 tracking-tight uppercase flex items-center gap-1.5">
              <Package className="w-4 h-4 text-amber-500" />
              Cabinet Refill Tracker
            </h3>

            {profileMedicines.length === 0 ? (
              <p className="text-xs text-slate-450 dark:text-slate-500 py-4 text-center">
                Add medicines to track your medicine inventory levels here.
              </p>
            ) : (
              <div className="space-y-4">
                {profileMedicines.slice(0, 3).map((med) => {
                  const percentLeft = Math.min(100, Math.max(0, Math.round((med.currentCount / (med.refillAmount || 30)) * 100)));
                  const isLow = med.currentCount <= med.lowStockThreshold;

                  return (
                    <div 
                      key={med.id} 
                      className={`flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50/50 dark:bg-slate-950/20 px-4 py-3 border rounded-xl transition-all ${
                        isLow 
                          ? 'border-red-200/50 dark:border-red-900/10' 
                          : 'border-slate-100 dark:border-slate-800/60'
                      }`}
                    >
                      <div className={`w-9 h-9 flex items-center justify-center rounded-lg ${
                        isLow 
                          ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/30' 
                          : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/30'
                      }`}>
                        <Pill className="w-5 h-5" />
                      </div>

                      <div className="flex-1 space-y-1.5 min-w-0">
                        <div className="flex justify-between items-center text-xs">
                          <p className="font-extrabold text-slate-800 dark:text-slate-105 truncate">
                            {med.name}
                          </p>
                          <span className={`text-[10px] font-bold uppercase ${
                            isLow ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}>
                            {isLow ? 'Low Stock' : 'Stocked'}
                          </span>
                        </div>

                        {/* Inventory count progress bar */}
                        <div className="h-1.5 w-full bg-slate-150 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${isLow ? 'bg-amber-400' : 'bg-emerald-500'}`} 
                            style={{ width: `${percentLeft}%` }}
                          />
                        </div>

                        <div className="flex justify-between text-[10px] text-slate-450 dark:text-slate-500 font-bold uppercase tracking-wider">
                          <span>{med.currentCount} left</span>
                          <span>Cap: {med.refillAmount || 30} doses</span>
                        </div>
                      </div>

                      {/* Action trigger done */}
                      <button
                        onClick={() => onRefill(med.id)}
                        className={`text-xs px-3 py-1.5 font-bold rounded-lg border cursor-pointer self-end sm:self-center shrink-0 transition-transform hover:scale-105 active:scale-95 ${
                          isLow 
                            ? 'bg-red-600 border-red-500 text-white hover:bg-red-700' 
                            : 'bg-white text-slate-705 border-slate-205 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
                        }`}
                      >
                        Refill Done
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
