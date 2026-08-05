import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Trash2, Calendar, Clipboard, Pill, Layers, Heart, Droplet, Activity, Sparkles, AlertTriangle } from 'lucide-react';
import { Medicine, MedicineType, Profile } from '../types';

interface MedicineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (medicine: Omit<Medicine, 'profileId'>) => void;
  editingMedicine?: Medicine | null;
}

const MEDICINE_TYPES: { type: MedicineType; label: string; icon: React.ReactNode }[] = [
  { type: 'pill', label: 'Pill', icon: <Pill className="w-5 h-5" /> },
  { type: 'tablet', label: 'Tablet', icon: <Layers className="w-5 h-5" /> },
  { type: 'liquid', label: 'Liquid', icon: <Droplet className="w-5 h-5" /> },
  { type: 'injection', label: 'Injection', icon: <Activity className="w-5 h-5" /> },
  { type: 'inhaler', label: 'Inhaler', icon: <Heart className="w-5 h-5" /> },
  { type: 'other', label: 'Other', icon: <Sparkles className="w-5 h-5" /> },
];

const COLOR_TAGS = [
  { name: 'Indigo', value: 'indigo', bg: 'bg-indigo-500', text: 'text-indigo-500', badge: 'bg-indigo-50 dark:bg-indigo-950/45 text-indigo-700 dark:text-indigo-400' },
  { name: 'Emerald', value: 'emerald', bg: 'bg-emerald-500', text: 'text-emerald-500', badge: 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-400' },
  { name: 'Sky', value: 'sky', bg: 'bg-sky-500', text: 'text-sky-500', badge: 'bg-sky-50 dark:bg-sky-950/45 text-sky-700 dark:text-sky-400' },
  { name: 'Rose', value: 'rose', bg: 'bg-rose-500', text: 'text-rose-500', badge: 'bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400' },
  { name: 'Amber', value: 'amber', bg: 'bg-amber-500', text: 'text-amber-500', badge: 'bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-400' },
  { name: 'Violet', value: 'violet', bg: 'bg-violet-500', text: 'text-violet-500', badge: 'bg-violet-50 dark:bg-violet-950/45 text-violet-700 dark:text-violet-400' },
];

export default function MedicineModal({ isOpen, onClose, onSave, editingMedicine }: MedicineModalProps) {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [type, setType] = useState<MedicineType>('pill');
  const [frequency, setFrequency] = useState<'once' | 'twice' | 'thrice' | 'custom'>('once');
  const [times, setTimes] = useState<string[]>(['08:00']);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [colorTag, setColorTag] = useState('indigo');
  
  // Stock tracking states
  const [currentCount, setCurrentCount] = useState(30);
  const [lowStockThreshold, setLowStockThreshold] = useState(7);
  const [refillAmount, setRefillAmount] = useState(30);

  // Sync state if editing
  useEffect(() => {
    if (editingMedicine) {
      setName(editingMedicine.name);
      setDosage(editingMedicine.dosage);
      setType(editingMedicine.type);
      setFrequency(editingMedicine.frequency);
      setTimes([...editingMedicine.times]);
      setStartDate(editingMedicine.startDate);
      setEndDate(editingMedicine.endDate || '');
      setNotes(editingMedicine.notes);
      setColorTag(editingMedicine.colorTag);
      setCurrentCount(editingMedicine.currentCount);
      setLowStockThreshold(editingMedicine.lowStockThreshold);
      setRefillAmount(editingMedicine.refillAmount);
    } else {
      // Reset to defaults
      setName('');
      setDosage('');
      setType('pill');
      setFrequency('once');
      setTimes(['08:00']);
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate('');
      setNotes('');
      setColorTag('indigo');
      setCurrentCount(30);
      setLowStockThreshold(7);
      setRefillAmount(30);
    }
  }, [editingMedicine, isOpen]);

  // Adjust times list when frequency changes
  const handleFrequencyChange = (freq: 'once' | 'twice' | 'thrice' | 'custom') => {
    setFrequency(freq);
    if (freq === 'once') {
      setTimes(['08:00']);
    } else if (freq === 'twice') {
      setTimes(['08:00', '20:00']);
    } else if (freq === 'thrice') {
      setTimes(['08:00', '14:00', '20:00']);
    } else if (freq === 'custom' && times.length === 0) {
      setTimes(['08:00']);
    }
  };

  const addTimeSlot = () => {
    setTimes([...times, '12:00']);
  };

  const removeTimeSlot = (index: number) => {
    if (times.length <= 1) return;
    const nextTimes = [...times];
    nextTimes.splice(index, 1);
    setTimes(nextTimes);
  };

  const handleTimeChange = (index: number, val: string) => {
    const nextTimes = [...times];
    nextTimes[index] = val;
    setTimes(nextTimes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!dosage.trim()) return;

    // Filter duplicate or invalid times
    const cleanTimes = Array.from(new Set(times)).sort() as string[];

    onSave({
      id: editingMedicine?.id || `med_${Date.now()}`,
      name: name.trim(),
      dosage: dosage.trim(),
      type,
      frequency,
      times: cleanTimes,
      startDate,
      endDate: endDate || undefined,
      notes: notes.trim(),
      colorTag,
      active: editingMedicine ? editingMedicine.active : true,
      currentCount,
      lowStockThreshold,
      refillAmount
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-lg my-8 bg-white dark:bg-stone-900 rounded-3xl shadow-xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 dark:border-stone-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-500`}>
              <Pill className="w-5 h-5 animate-pulse" />
            </div>
            <h3 className="font-semibold text-lg text-stone-900 dark:text-stone-100">
              {editingMedicine ? 'Edit Medicine Details' : 'Add New Medicine'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* General info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400">
                Medicine Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aspirin, Lipitor"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-sans"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400">
                Dosage Amount *
              </label>
              <input
                type="text"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="e.g. 500mg, 10ml, 2 units"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-sans"
                required
              />
            </div>
          </div>

          {/* Icon Type Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400 block">
              Form Factor (Type)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {MEDICINE_TYPES.map((t) => {
                const isSelected = type === t.type;
                return (
                  <button
                    key={t.type}
                    type="button"
                    onClick={() => setType(t.type)}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all text-xs gap-1.5 hover:scale-103 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-500/10 border-blue-500 text-blue-600 dark:text-blue-400'
                        : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-950'
                    }`}
                  >
                    {t.icon}
                    <span className="font-medium text-[10px]">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color tag selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400 block">
              Visual Color Theme Tag
            </label>
            <div className="flex gap-3">
              {COLOR_TAGS.map((col) => {
                const isSelected = colorTag === col.value;
                return (
                  <button
                    key={col.value}
                    type="button"
                    onClick={() => setColorTag(col.value)}
                    className={`w-8 h-8 rounded-full border-2 transition-all relative shrink-0 cursor-pointer hover:scale-110 flex items-center justify-center ${col.bg} ${
                      isSelected ? 'border-stone-900 dark:border-stone-100 scale-105' : 'border-transparent'
                    }`}
                    title={col.name}
                  >
                    {isSelected && (
                      <span className="block w-2.5 h-2.5 bg-white rounded-full shadow-xs" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schedule panel */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-5 space-y-4">
            <h4 className="text-sm font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-500" />
              Dosage Timing Schedule
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400">
                  Adherence Frequency
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['once', 'twice', 'thrice', 'custom'] as const).map((f) => {
                    const isSelected = frequency === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => handleFrequencyChange(f)}
                        className={`py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors capitalize ${
                          isSelected
                            ? 'bg-blue-500 text-white border-blue-500'
                            : 'border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-950'
                        }`}
                      >
                        {f === 'once' ? 'Once daily' : f === 'twice' ? 'Twice daily' : f === 'thrice' ? 'Thrice daily' : 'Custom times'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic list of scheduled hours */}
              <div className="space-y-2">
                <label className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400">
                  <span>Dose Alarm Hours</span>
                  {frequency === 'custom' && (
                    <button
                      type="button"
                      onClick={addTimeSlot}
                      className="text-[10px] text-blue-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer font-bold"
                    >
                      <Plus className="w-3 h-3" /> Add Time
                    </button>
                  )}
                </label>

                <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                  {times.map((timeValue, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="time"
                        value={timeValue}
                        onChange={(e) => handleTimeChange(index, e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:border-blue-500 transition-colors"
                        required
                      />
                      {frequency === 'custom' && times.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTimeSlot(index)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          title="Remove time"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Start and end dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400">
                  Treatment Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400">
                  Target End Date <span className="text-[10px] text-stone-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate}
                  className="w-full px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Refill Inventory Tracking Panel */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-5 space-y-4">
            <h4 className="text-sm font-semibold text-stone-800 dark:text-stone-200 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Clipboard className="w-4 h-4 text-amber-500" />
                Refill & Stock Tracker
              </span>
              {currentCount <= lowStockThreshold && (
                <span className="text-[10px] px-2 py-0.5 font-bold rounded-full bg-rose-100 text-rose-700 animate-pulse flex items-center gap-1 dark:bg-rose-950/40">
                  <AlertTriangle className="w-3 h-3" /> Low Stock Warning
                </span>
              )}
            </h4>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold uppercase text-stone-550 dark:text-stone-400 truncate">
                  Pills Remaining
                </label>
                <input
                  type="number"
                  value={currentCount}
                  onChange={(e) => setCurrentCount(Math.max(0, parseInt(e.target.value) || 0))}
                  min={0}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold uppercase text-stone-550 dark:text-stone-400 truncate">
                  Low Stock Alert At
                </label>
                <input
                  type="number"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(Math.max(0, parseInt(e.target.value) || 0))}
                  min={0}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold uppercase text-stone-550 dark:text-stone-400 truncate">
                  Refill Pack Size
                </label>
                <input
                  type="number"
                  value={refillAmount}
                  onChange={(e) => setRefillAmount(Math.max(1, parseInt(e.target.value) || 1))}
                  min={1}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Notes/Instructions */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-5 space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-550 dark:text-stone-400">
              Usage Notes / Instructions
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Take with food, after a meal, avoid cold beverages..."
              className="w-full h-20 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-sans resize-none"
              maxLength={150}
            />
          </div>
        </form>

        {/* Footer controls */}
        <div className="p-6 bg-stone-50 dark:bg-stone-950 border-t border-stone-100 dark:border-stone-800 shrink-0 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 text-sm font-medium border border-stone-200 dark:border-stone-800 rounded-xl text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!name.trim() || !dosage.trim()}
            className="flex-1 py-3 text-sm font-medium bg-blue-500 hover:bg-blue-600 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 disabled:cursor-not-allowed text-white rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-1.5"
          >
            {editingMedicine ? 'Update Medicine' : 'Save Prescription'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
