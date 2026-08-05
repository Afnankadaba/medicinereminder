import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlarmClock, Volume2, Bell, Check, X, Clock, HelpCircle, Pill, Layers, Droplet, Activity, Sparkles, Heart } from 'lucide-react';
import { Medicine, MedicineType } from '../types';
import { playAlarmSound } from '../utils/audio';

interface ActiveReminderAlertProps {
  isOpen: boolean;
  medicine: {
    id: string;
    name: string;
    dosage: string;
    type: MedicineType;
    colorTag: string;
    scheduledTime: string;
    date: string;
  };
  soundEnabled: boolean;
  onTake: () => void;
  onSkip: () => void;
  onSnooze: (minutes: number) => void;
}

export default function ActiveReminderAlert({
  isOpen,
  medicine,
  soundEnabled,
  onTake,
  onSkip,
  onSnooze
}: ActiveReminderAlertProps) {
  const [snoozeActive, setSnoozeActive] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSnoozeActive(false);
      return;
    }

    // Play initial beep
    if (soundEnabled) {
      playAlarmSound();
    }

    // Loop alarm sound every 4.5 seconds while open and enabled
    const interval = setInterval(() => {
      if (soundEnabled) {
        playAlarmSound();
      }
    }, 4500);

    return () => clearInterval(interval);
  }, [isOpen, soundEnabled]);

  if (!isOpen) return null;

  const getDoseIcon = (type: string, className = "w-12 h-12") => {
    switch (type) {
      case 'pill': return <Pill className={className} />;
      case 'tablet': return <Layers className={className} />;
      case 'liquid': return <Droplet className={className} />;
      case 'injection': return <Activity className={className} />;
      case 'inhaler': return <Heart className={className} />;
      default: return <Sparkles className={className} />;
    }
  };

  const getColorClass = (color: string) => {
    switch (color) {
      case 'emerald': return 'bg-emerald-500 ring-emerald-500/30 text-emerald-50 dark:text-emerald-100';
      case 'sky': return 'bg-sky-500 ring-sky-500/30 text-sky-50 dark:text-sky-100';
      case 'rose': return 'bg-rose-500 ring-rose-500/30 text-rose-50 dark:text-rose-100';
      case 'amber': return 'bg-amber-500 ring-amber-500/30 text-amber-50 dark:text-amber-100';
      case 'violet': return 'bg-violet-500 ring-violet-500/30 text-violet-50 dark:text-violet-100';
      default: return 'bg-indigo-500 ring-indigo-500/30 text-indigo-50 dark:text-indigo-100';
    }
  };

  return (
    <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 30 }}
        className="w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-850 shadow-2xl rounded-3xl p-6 sm:p-8 overflow-hidden text-center space-y-6"
      >
        {/* Pulsing Bell Icon & Ring Header */}
        <div className="flex flex-col items-center space-y-2">
          <div className="relative">
            <motion.div
              animate={{ scale: [1, 1.25, 1], opacity: [0.3, 0, 0.3] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="absolute inset-0 rounded-full bg-blue-500/15"
            />
            <div className="relative p-4 rounded-full bg-blue-500/10 text-blue-500">
              <AlarmClock className="w-8 h-8 animate-bounce" />
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-500">
            Regimen Alarm Triggered
          </span>
          <h3 className="font-extrabold text-xl text-stone-900 dark:text-stone-100 font-sans">
            Time for Medication
          </h3>
        </div>

        {/* Medicine Highlight Badge */}
        <div className={`p-5 rounded-2xl flex flex-col items-center justify-center space-y-2.5 ${getColorClass(medicine.colorTag)} shadow-lg ring-4`}>
          <div className="p-2 rounded-full bg-white/20">
            {getDoseIcon(medicine.type, "w-8 h-8")}
          </div>
          <div>
            <h4 className="text-xl font-bold font-sans tracking-wide leading-tight">
              {medicine.name}
            </h4>
            <p className="text-xs font-semibold opacity-90 mt-0.5">
              Target Dose: {medicine.dosage}
            </p>
          </div>
        </div>

        {/* Subtitle scheduling details */}
        <div className="space-y-1 text-xs text-stone-500 dark:text-stone-400">
          <p className="font-sans">Scheduled Slot: <strong>{medicine.scheduledTime}</strong></p>
          {soundEnabled && (
            <p className="text-[10px] text-blue-500 font-bold flex items-center justify-center gap-1">
              <Volume2 className="w-3.5 h-3.5" /> Alarm sound synthesizing in background...
            </p>
          )}
        </div>

        {/* Buttons */}
        <div className="space-y-3 pt-2">
          <button
            onClick={onTake}
            className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 font-extrabold text-sm text-white rounded-xl shadow-md transition-all active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-5 h-5" /> Mark as Taken
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onSkip}
              className="py-3 border border-stone-250 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-850/50 text-stone-700 dark:text-stone-300 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1"
            >
              <X className="w-4 h-4 text-stone-500" /> Skip Dose
            </button>

            {/* In-Alert Snooze Options */}
            <div className="relative">
              {!snoozeActive ? (
                <button
                  onClick={() => setSnoozeActive(true)}
                  className="w-full py-3 border border-stone-250 dark:border-stone-800 hover:bg-stone-55 hover:bg-stone-50 dark:hover:bg-stone-850/50 text-stone-700 dark:text-stone-300 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <Clock className="w-4 h-4 text-violet-500" /> Snooze Alarm
                </button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute inset-0 bg-stone-50 dark:bg-stone-950 border border-stone-250 dark:border-stone-800 rounded-xl flex items-center p-0.5 justify-between gap-1 shadow-xs"
                >
                  <button
                    onClick={() => onSnooze(5)}
                    className="flex-1 py-1 px-1 bg-violet-100 hover:bg-violet-200 dark:bg-violet-950/40 text-violet-750 dark:text-violet-300 rounded-md text-[10px] font-bold text-center cursor-pointer"
                  >
                    5m
                  </button>
                  <button
                    onClick={() => onSnooze(10)}
                    className="flex-1 py-1 px-1 bg-violet-100 hover:bg-violet-200 dark:bg-violet-950/40 text-violet-750 dark:text-violet-300 rounded-md text-[10px] font-bold text-center cursor-pointer"
                  >
                    10m
                  </button>
                  <button
                    onClick={() => onSnooze(15)}
                    className="flex-1 py-1 px-1 bg-violet-100 hover:bg-violet-200 dark:bg-violet-950/40 text-violet-750 dark:text-violet-300 rounded-md text-[10px] font-bold text-center cursor-pointer"
                  >
                    15m
                  </button>
                  <button
                    onClick={() => setSnoozeActive(false)}
                    className="p-1 text-stone-400 hover:text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-850 rounded-md shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
