import React from 'react';
import { motion } from 'motion/react';
import { Plus, Edit2, Trash2, Play, Pause, RefreshCw, Layers, Pill, Droplet, Activity, Sparkles, Heart, BellRing, ClipboardCheck, MessageCircleWarning } from 'lucide-react';
import { Medicine } from '../types';
import { getColorTheme } from '../utils/visuals';

interface MedicinesViewProps {
  medicines: Medicine[];
  activeProfileId: string;
  onEditMedicine: (medicine: Medicine) => void;
  onDeleteMedicine: (id: string) => void;
  onToggleActive: (id: string) => void;
  onRefill: (id: string) => void;
  onTriggerAddMedicine: () => void;
}

export default function MedicinesView({
  medicines,
  activeProfileId,
  onEditMedicine,
  onDeleteMedicine,
  onToggleActive,
  onRefill,
  onTriggerAddMedicine
}: MedicinesViewProps) {
  // Filter medicines by active profile
  const profileMedicines = medicines.filter(m => m.profileId === activeProfileId);

  const getDoseIcon = (type: string, className = "w-5 h-5") => {
    switch (type) {
      case 'pill': return <Pill className={className} />;
      case 'tablet': return <Layers className={className} />;
      case 'liquid': return <Droplet className={className} />;
      case 'injection': return <Activity className={className} />;
      case 'inhaler': return <Heart className={className} />;
      default: return <Sparkles className={className} />;
    }
  };

  const getFrequencyLabel = (med: Medicine) => {
    switch (med.frequency) {
      case 'once': return 'Once Daily';
      case 'twice': return `Twice Daily (${med.times.join(', ')})`;
      case 'thrice': return `Thrice Daily (${med.times.join(', ')})`;
      case 'custom': return `${med.times.length} times custom daily (${med.times.join(', ')})`;
      default: return 'Scheduled';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-150 text-xl tracking-tight uppercase">
            My Prescriptions
          </h3>
          <p className="text-xs text-slate-500">
            Configure and maintain active regimens and stock counts
          </p>
        </div>
        
        <button
          onClick={onTriggerAddMedicine}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Medicine
        </button>
      </div>

      {profileMedicines.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl text-center space-y-4"
        >
          <div className="relative w-36 h-36 flex items-center justify-center bg-blue-600/5 dark:bg-blue-600/10 rounded-full">
            <svg viewBox="0 0 100 100" className="w-24 h-24 text-blue-400/40">
              <path d="M20,60 C20,30 35,20 50,20 C65,20 80,30 80,60" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <rect x="35" y="55" width="30" height="25" rx="5" fill="currentColor" fillOpacity="0.8" />
              <circle cx="50" cy="40" r="10" fill="currentColor" fillOpacity="0.4" />
            </svg>
          </div>
          
          <div className="space-y-1.5 max-w-sm">
            <h4 className="font-bold text-slate-800 dark:text-slate-200">Prescription Cabinet is Empty</h4>
            <p className="text-xs text-slate-500">
              No medical regimens configured yet. Create a medicine tracker to get reminders.
            </p>
          </div>

          <button
            onClick={onTriggerAddMedicine}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Create Prescription
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profileMedicines.map((med) => {
            const colors = getColorTheme(med.colorTag);
            const isLowStock = med.currentCount <= med.lowStockThreshold;

            return (
              <motion.div
                key={med.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-xs transition-transform duration-200 relative overflow-hidden flex flex-col justify-between ${
                  med.active 
                    ? 'border-slate-200 dark:border-slate-855 hover:shadow-md' 
                    : 'border-slate-200/50 dark:border-slate-900 opacity-65 grayscale-30'
                }`}
              >
                {/* Visual Accent */}
                <div className={`absolute top-0 left-0 w-1.5 h-full ${colors.bg}`} />

                {/* Top Section */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 pl-2">
                    <div className="flex items-start gap-3">
                      <div className={`p-3 rounded-2xl ${colors.bgLight} ${colors.text} shrink-0`}>
                        {getDoseIcon(med.type, "w-6 h-6")}
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-800 dark:text-slate-150 text-base">
                            {med.name}
                          </h4>
                          {med.active ? (
                            <span className="text-[10px] uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-bold px-1.5 py-0.5 rounded-md">
                              Active
                            </span>
                          ) : (
                            <span className="text-[10px] uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-500 font-semibold px-1.5 py-0.5 rounded-md">
                              Paused
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Dosage: {med.dosage}
                        </p>
                      </div>
                    </div>

                    {/* Quick play/pause switch */}
                    <button
                      onClick={() => onToggleActive(med.id)}
                      className={`p-2 rounded-xl border cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors ${
                        med.active 
                          ? 'border-emerald-200 text-emerald-600 dark:border-emerald-900 dark:text-emerald-400' 
                          : 'border-slate-200 text-slate-500 dark:border-slate-850 dark:text-slate-500'
                      }`}
                      title={med.active ? 'Pause reminders' : 'Activate reminders'}
                    >
                      {med.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Frequency and dates */}
                  <div className="space-y-2 text-xs text-slate-500 dark:text-slate-400 pl-2">
                    <div className="flex items-center gap-1.5 font-medium">
                      <ClipboardCheck className="w-4 h-4 text-slate-400" />
                      <span>{getFrequencyLabel(med)}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-sans">
                      <BellRing className="w-4 h-4 text-slate-400" />
                      <span>
                        Starts {new Date(med.startDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        {med.endDate && ` • Ends ${new Date(med.endDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`}
                      </span>
                    </div>

                    {med.notes && (
                      <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-850 text-[11px] italic leading-relaxed text-slate-650 dark:text-slate-400">
                        {med.notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Section - Pill stock counters & actions */}
                <div className="border-t border-slate-100 dark:border-slate-850 pt-4 mt-4 flex items-center justify-between gap-2 pl-2">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {isLowStock ? (
                      <div className="space-y-0.5">
                        <span className="font-bold text-red-500 flex items-center gap-1">
                          <MessageCircleWarning className="w-3.5 h-3.5" /> Low Stock Warning
                        </span>
                        <p className="text-[10px] text-slate-400 font-sans">
                          {med.currentCount} left (Alert below {med.lowStockThreshold})
                        </p>
                      </div>
                    ) : (
                      <span className="font-medium">
                        Qty Left: <strong className="text-slate-800 dark:text-slate-200">{med.currentCount}</strong> doses
                      </span>
                    )}
                  </div>

                  {/* Refill Button, Edit & Delete */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onRefill(med.id)}
                      className="p-1.5 bg-blue-50 hover:bg-blue-105 dark:bg-blue-950/20 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold pr-2"
                      title={`Add standard refill of ${med.refillAmount} pills`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refill</span>
                    </button>

                    <button
                      onClick={() => onEditMedicine(med)}
                      className="p-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-855 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-lg transition-colors cursor-pointer"
                      title="Edit regimen details"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onDeleteMedicine(med.id)}
                      className="p-1.5 border border-rose-100 dark:border-rose-950/50 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/25 rounded-lg transition-colors cursor-pointer"
                      title="Delete medical regimen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
