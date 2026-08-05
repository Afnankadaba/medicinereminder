import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  TrendingUp, 
  Calendar, 
  Zap, 
  Check, 
  X, 
  Search, 
  Clock, 
  Award 
} from 'lucide-react';
import { Medicine, DoseHistoryItem } from '../types';
import { calculateStreak, calculateMedicineAdherence, getDoseSlotsForDate } from '../utils/compliance';
import { getColorTheme } from '../utils/visuals';

interface HistoryViewProps {
  medicines: Medicine[];
  history: DoseHistoryItem[];
  currentTime: Date;
  activeProfileId: string;
}

export default function HistoryView({
  medicines,
  history,
  currentTime,
  activeProfileId
}: HistoryViewProps) {
  const [selectedMedicineFilter, setSelectedMedicineFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const profileMedicines = useMemo(() => medicines.filter(m => m.profileId === activeProfileId), [medicines, activeProfileId]);
  const profileHistory = useMemo(() => history.filter(h => h.profileId === activeProfileId), [history, activeProfileId]);

  // Compute stats
  const activeStreak = useMemo(() => {
    return calculateStreak(profileMedicines, profileHistory, currentTime);
  }, [profileMedicines, profileHistory, currentTime]);

  // Generate compliance data for the last 30 days to build the calendar heatmap
  const last30DaysHeatmap = useMemo(() => {
    const data = [];
    const today = new Date(currentTime);
    
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      const slots = getDoseSlotsForDate(dateStr, profileMedicines, profileHistory, currentTime);
      const scheduledCount = slots.length;
      
      // Calculate daily adherence
      let adherence = 0;
      let status: 'empty' | 'perfect' | 'good' | 'poor' | 'zero' = 'empty';
      
      if (scheduledCount > 0) {
        const taken = slots.filter(s => s.status === 'taken').length;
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
        slots
      });
    }
    return data;
  }, [profileMedicines, profileHistory, currentTime]);

  // Overall compliance (average over last 30 days of active doses)
  const overallAdherence = useMemo(() => {
    let totalScheduled = 0;
    let totalTaken = 0;
    
    last30DaysHeatmap.forEach(day => {
      day.slots.forEach(slot => {
        // Skip future unscheduled slots if any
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

  // Filtered dose status logs
  const filteredLogs = useMemo(() => {
    return profileHistory
      .filter(item => {
        const matchesMedicine = selectedMedicineFilter === 'all' || item.medicineId === selectedMedicineFilter;
        const matchesSearch = searchQuery.trim() === '' || 
          item.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.dosage && item.dosage.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesMedicine && matchesSearch;
      })
      .sort((a, b) => b.actionTimestamp - a.actionTimestamp); // Newest first
  }, [profileHistory, selectedMedicineFilter, searchQuery]);

  // Heatmap tooltips and rendering
  const getHeatmapColorClass = (status: string) => {
    switch (status) {
      case 'perfect': return 'bg-emerald-500 hover:ring-2 hover:ring-emerald-400 dark:hover:ring-emerald-300';
      case 'good': return 'bg-emerald-300 hover:ring-2 hover:ring-emerald-250 dark:hover:ring-emerald-400 text-emerald-900';
      case 'poor': return 'bg-amber-400 hover:ring-2 hover:ring-amber-300 text-amber-950';
      case 'zero': return 'bg-rose-500 hover:ring-2 hover:ring-rose-400';
      default: return 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-400 dark:text-slate-650';
    }
  };

  const getAdherenceDescription = (adherence: number, count: number) => {
    if (count === 0) return 'No doses scheduled';
    return `${adherence}% compliance (${count} doses scheduled)`;
  };

  return (
    <div className="space-y-6">
      {/* Visual Analytics Hero Dashboard banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Adherence Card */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-5 text-white shadow-md relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-10">
            <TrendingUp className="w-32 h-32" />
          </div>
          <div className="space-y-3 relative z-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              30-Day Adherence
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold font-sans">
                {overallAdherence}%
              </span>
              <span className="text-xs text-blue-150 font-medium">Compliance Avg</span>
            </div>
            <p className="text-[10px] text-blue-100 leading-normal">
              {overallAdherence >= 85 
                ? "🏥 Excellent medical adherence! Keep following your schedule." 
                : "💡 Tips: Set consistent hours to increase your coverage percentage."
              }
            </p>
          </div>
        </div>

        {/* Streak Counter Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-805 rounded-3xl p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-4 right-4 p-2 bg-amber-50 dark:bg-amber-950/20 text-amber-500 rounded-xl">
            <Zap className="w-5 h-5 fill-amber-500 animate-pulse" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Streak
            </p>
            <h4 className="text-3xl font-black text-slate-800 dark:text-slate-150 font-sans">
              {activeStreak} {activeStreak === 1 ? 'Day' : 'Days'}
            </h4>
          </div>
          <p className="text-xs text-slate-550 dark:text-slate-400 mt-2 font-medium">
            {activeStreak > 0 
              ? `🔥 You've taken all daily doses for ${activeStreak} days straight!` 
              : "⏳ Log continuous compliance slots to boot your streak."
            }
          </p>
        </div>

        {/* Prescriptions summary Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-805 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-550 dark:text-slate-400">
              Prescribed Therapies
            </p>
            <span className="p-1 px-2.5 rounded-full bg-blue-50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400 text-xs font-bold font-sans">
              {profileMedicines.length} Configured
            </span>
          </div>
          <div className="space-y-1.5 mt-2">
            <span className="text-3xl font-extrabold text-slate-800 dark:text-slate-150 font-sans">
              {profileMedicines.filter(m => m.active).length}
            </span>
            <span className="text-xs text-slate-500 font-medium ml-1">Active regimens</span>
          </div>
          <p className="text-[11px] text-slate-550 dark:text-slate-400">
            {profileMedicines.length - profileMedicines.filter(m => m.active).length} therapy regimens paused.
          </p>
        </div>
      </div>

      {/* Heatmap Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-805 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <h4 className="font-bold text-slate-800 dark:text-slate-205 text-sm sm:text-base flex items-center gap-2 uppercase tracking-tight">
          <Calendar className="w-5 h-5 text-blue-550" />
          Adherence Heatmap (Past 30 Days)
        </h4>

        {/* Heatmap Grid of boxes */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
          {last30DaysHeatmap.map((day) => {
            const hasScheduled = day.scheduledCount > 0;
            return (
              <div
                key={day.dateStr}
                className="group relative flex flex-col items-center p-2 rounded-xl border border-slate-100 dark:border-slate-850"
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold transition-all text-white shrink-0 ${getHeatmapColorClass(day.status)} ${!hasScheduled ? 'text-slate-400 dark:text-slate-550' : ''}`}>
                  {day.dayNum}
                </div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mt-1 text-center scale-90">
                  {day.monthLabel}
                </span>

                {/* Grid Hover Popup Tooltip info */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-25 hidden group-hover:block bg-slate-900 border border-slate-800 text-white rounded-lg p-2.5 shadow-lg text-center max-w-[150px] pointer-events-none text-[10px] animate-in fade-in slide-in-from-bottom-1 duration-100 shrink-0">
                  <p className="font-bold border-b border-slate-800 pb-1 mb-1 whitespace-nowrap">
                    {day.dateStr}
                  </p>
                  <p className="font-semibold text-slate-300">
                    {getAdherenceDescription(day.adherence, day.scheduledCount)}
                  </p>
                  {day.scheduledCount > 0 && (
                    <div className="mt-1 flex flex-col gap-0.5 max-h-[60px] overflow-y-auto pt-1 border-t border-slate-800/55 text-left">
                      {day.slots.map(s => (
                        <div key={s.id} className="flex items-center gap-1 text-[9px] truncate">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.status === 'taken' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          <span className="truncate max-w-[90px]">{s.medicineName}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Heatmap Legend indicator */}
        <div className="flex items-center justify-start gap-4 flex-wrap text-[10px] sm:text-xs text-slate-500 border-t border-slate-150 dark:border-slate-850 pt-3">
          <span className="font-semibold text-slate-650 dark:text-slate-450 uppercase">Compliance:</span>
          <div className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded bg-emerald-500" />
            <span>100% Perfect</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded bg-emerald-300" />
            <span>&gt;=70% Good</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded bg-amber-400" />
            <span>&lt;70% Adhered</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded bg-rose-500" />
            <span>0% compliance</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-850" />
            <span>Unscheduled days</span>
          </div>
        </div>
      </div>

      {/* Compliance breakdown by single medicine */}
      <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-805 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <h4 className="font-bold text-slate-800 dark:text-slate-205 text-sm sm:text-base flex items-center gap-2 uppercase tracking-tight">
          <Award className="w-5 h-5 text-amber-500" />
          Individual Therapy Performance
        </h4>

        {profileMedicines.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            No medication regimens configured to track compliance metrics.
          </p>
        ) : (
          <div className="space-y-4">
            {profileMedicines.map(med => {
              const compliance = calculateMedicineAdherence(med, profileHistory, 30);
              return (
                <div key={med.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-250">
                      {med.name} <span className="font-medium text-[10px] text-slate-400">({med.dosage})</span>
                    </span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      {compliance}% adherence
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${compliance}%` }}
                      transition={{ duration: 0.8 }}
                      className={`h-full ${compliance >= 80 ? 'bg-emerald-500' : compliance >= 50 ? 'bg-amber-400' : 'bg-rose-500'}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* History log stream */}
      <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-805 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-150 dark:border-slate-850 pb-4">
          <h4 className="font-bold text-slate-800 dark:text-slate-205 text-sm sm:text-base flex items-center gap-2 uppercase tracking-tight">
            <Clock className="w-5 h-5 text-blue-550" />
            Compliance Event Logger
          </h4>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search history..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-805 text-[11px] rounded-lg text-slate-850 dark:text-slate-100 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
              />
            </div>

            <select
              value={selectedMedicineFilter}
              onChange={(e) => setSelectedMedicineFilter(e.target.value)}
              className="text-[11px] font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-805 p-1 px-1.5 rounded-lg text-slate-705 dark:text-slate-300"
            >
              <option value="all">All Medicines</option>
              {profileMedicines.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* List of actions */}
        <div className="max-h-[300px] overflow-y-auto pr-1 space-y-2">
          {filteredLogs.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              No historical compliance records found matching the filters.
            </p>
          ) : (
            filteredLogs.map(item => {
              const timestampLabel = new Date(item.actionTimestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
              const dateLabel = new Date(item.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
              
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-950/65 transition-colors text-xs border border-transparent hover:border-slate-200/40 dark:hover:border-slate-850/45"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-lg shrink-0 ${item.status === 'taken' ? 'bg-emerald-50 dark:bg-emerald-950/15 text-emerald-600' : 'bg-rose-50 dark:bg-rose-950/15 text-rose-500'}`}>
                      {item.status === 'taken' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="font-bold text-slate-850 dark:text-slate-105 leading-none">
                        {item.medicineName} <span className="font-medium text-[10px] text-slate-500">({item.dosage})</span>
                      </p>
                      <p className="text-[10px] text-slate-500 font-sans mt-0.5">
                        Scheduled Slot: {item.scheduledTime} on {dateLabel}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.status === 'taken' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-650 dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-450'}`}>
                      {item.status === 'taken' ? 'Taken' : 'Skipped'}
                    </span>
                    <p className="text-[9px] text-slate-400 mt-1 font-sans font-medium">{timestampLabel}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
