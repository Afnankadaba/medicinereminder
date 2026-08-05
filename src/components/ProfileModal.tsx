import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, UserPlus, Check } from 'lucide-react';
import { Profile } from '../types';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
  existingProfiles: Profile[];
}

const AVATAR_COLORS = [
  { name: 'Indigo', value: 'indigo', bgClass: 'bg-indigo-500', borderClass: 'border-indigo-600' },
  { name: 'Rose', value: 'rose', bgClass: 'bg-rose-500', borderClass: 'border-rose-600' },
  { name: 'Amber', value: 'amber', bgClass: 'bg-amber-500', borderClass: 'border-amber-600' },
  { name: 'Emerald', value: 'emerald', bgClass: 'bg-emerald-500', borderClass: 'border-emerald-600' },
  { name: 'Sky', value: 'sky', bgClass: 'bg-sky-500', borderClass: 'border-sky-600' },
  { name: 'Violet', value: 'violet', bgClass: 'bg-violet-500', borderClass: 'border-violet-600' },
];

export default function ProfileModal({ isOpen, onClose, onSave, existingProfiles }: ProfileModalProps) {
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState('violet');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Profile name is required');
      return;
    }

    if (existingProfiles.some(p => p.name.toLowerCase() === trimmedName.toLowerCase())) {
      setError('A profile with this name already exists.');
      return;
    }

    onSave(trimmedName, selectedColor);
    setName('');
    setSelectedColor('violet');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-md overflow-hidden bg-white dark:bg-stone-900 rounded-2xl shadow-xl border border-stone-200 dark:border-stone-800"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-lg text-stone-900 dark:text-stone-100">Add New Profile</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
              Profile Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Mom, Alex, Self"
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-sans"
              maxLength={20}
              required
            />
            {error && (
              <p className="text-xs font-medium text-red-500">{error}</p>
            )}
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
              Avatar Background Color
            </label>
            <div className="grid grid-cols-6 gap-3">
              {AVATAR_COLORS.map((color) => {
                const isSelected = selectedColor === color.value;
                return (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setSelectedColor(color.value)}
                    className={`relative aspect-square rounded-full flex items-center justify-center text-white font-medium hover:scale-105 transition-transform ${color.bgClass}`}
                    title={color.name}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="selectedColor"
                        className="absolute inset-0 rounded-full border-2 border-white dark:border-stone-900 flex items-center justify-center"
                      >
                        <Check className="w-4 h-4 text-white" />
                      </motion.div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              Create Profile
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
