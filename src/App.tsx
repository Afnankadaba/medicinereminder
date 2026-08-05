import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Calendar, 
  Layers, 
  Clock, 
  Sliders, 
  TrendingUp, 
  User, 
  Moon, 
  Sun, 
  Pill, 
  Award,
  BellRing,
  Trash2,
  BookmarkPlus,
  Compass,
  Layout,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
  PlusCircle,
  Users,
  Undo
} from 'lucide-react';

import { Profile, Medicine, DoseHistoryItem, AppSettings, MedicineType } from './types';
import { DEFAULT_PROFILES, DEFAULT_SETTINGS, getInitialMedicines, generateHistoricalData } from './utils/dummyData';
import ScheduleView from './components/ScheduleView';
import MedicinesView from './components/MedicinesView';
import HistoryView from './components/HistoryView';
import SettingsView from './components/SettingsView';
import ProfileModal from './components/ProfileModal';
import MedicineModal from './components/MedicineModal';
import ActiveReminderAlert from './components/ActiveReminderAlert';
import { getAvatarColorClass } from './utils/visuals';

export default function App() {
  // --- Core Persistent State ---
  const [profiles, setProfiles] = useState<Profile[]>(() => {
    const saved = localStorage.getItem('med_profiles');
    return saved ? JSON.parse(saved) : DEFAULT_PROFILES;
  });

  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    return localStorage.getItem('med_active_profile_id') || 'p-self';
  });

  const [medicines, setMedicines] = useState<Medicine[]>(() => {
    const saved = localStorage.getItem('med_medicines');
    return saved ? JSON.parse(saved) : getInitialMedicines();
  });

  const [history, setHistory] = useState<DoseHistoryItem[]>(() => {
    const saved = localStorage.getItem('med_history');
    if (saved) return JSON.parse(saved);
    // If no history exists, pre-load historical data to populate the charts
    const initialMeds = getInitialMedicines();
    return generateHistoricalData(initialMeds);
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('med_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  // --- UI/UX Flow states ---
  const [activeTab, setActiveTab] = useState<'today' | 'medicines' | 'history' | 'settings'>('today');
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [isMedicineModalOpen, setIsMedicineModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isProfileSwitcherOpen, setIsProfileSwitcherOpen] = useState(false);
  
  // Active alarm state
  const [activeAlarm, setActiveAlarm] = useState<{
    id: string; // medId_date_time
    medId: string;
    medName: string;
    dosage: string;
    type: MedicineType;
    colorTag: string;
    time: string;
    date: string;
    snoozeHistoryId?: string; // If triggered from an existing snooze row
  } | null>(null);

  // Action Undo Toast notification state
  const [toast, setToast] = useState<{
    id: string;
    message: string;
    undoAction: () => void;
  } | null>(null);

  // Auto-dismiss toast notification after 5 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Sync state to local storage when state changes
  useEffect(() => {
    localStorage.setItem('med_profiles', JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem('med_active_profile_id', activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    localStorage.setItem('med_medicines', JSON.stringify(medicines));
  }, [medicines]);

  useEffect(() => {
    localStorage.setItem('med_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('med_settings', JSON.stringify(settings));
  }, [settings]);

  // Dark mode trigger
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  // --- Standard clock and alarm checker timer loop ---
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(clockTimer);
  }, []);

  // Check reminder alarms every 15 seconds to ensure accuracy and catch minute switches
  useEffect(() => {
    const triggerChecker = setInterval(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      
      const hh = currentHour < 10 ? `0${currentHour}` : `${currentHour}`;
      const mm = currentMin < 10 ? `0${currentMin}` : `${currentMin}`;
      const currentTimeStr = `${hh}:${mm}`;
      const todayStr = now.toISOString().split('T')[0];

      // 1. Regular active medicine checks
      const activeRegimens = medicines.filter(m => m.profileId === activeProfileId && m.active);
      activeRegimens.forEach(med => {
        // Date checks
        if (todayStr >= med.startDate && (!med.endDate || todayStr <= med.endDate)) {
          med.times.forEach(time => {
            if (time === currentTimeStr) {
              // Have we already created a taken/skipped/snoozed record for this exact slot?
              const alreadyLogged = history.some(h => 
                h.medicineId === med.id && 
                h.date === todayStr && 
                h.scheduledTime === time
              );

              if (!alreadyLogged) {
                // Check if already ringing to avoid duplicates
                if (!activeAlarm || activeAlarm.medId !== med.id || activeAlarm.time !== time) {
                  triggerPopupNotification(med, time, todayStr);
                }
              }
            }
          });
        }
      });

      // 2. Snoozed reminder checks
      history.forEach(histItem => {
        if (
          histItem.profileId === activeProfileId && 
          histItem.status === 'snoozed' && 
          histItem.snoozedUntil && 
          histItem.snoozedUntil <= Date.now()
        ) {
          // Time to trigger snoozed dose
          const med = medicines.find(m => m.id === histItem.medicineId);
          if (med && med.active) {
            triggerPopupNotification(med, histItem.scheduledTime, histItem.date, histItem.id);
          }
        }
      });

    }, 12000);

    return () => clearInterval(triggerChecker);
  }, [medicines, history, activeProfileId, activeAlarm, settings]);

  // Register standard Blob service worker on mount & configure default notifications
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const swCode = `
        self.addEventListener('notificationclick', function(event) {
          event.notification.close();
          event.waitUntil(
            clients.matchAll({type: 'window'}).then(function(clientList) {
              for (var i = 0; i < clientList.length; i++) {
                var client = clientList[i];
                if (client.url === '/' && 'focus' in client) {
                  return client.focus();
                }
              }
              if (clients.openWindow) {
                return clients.openWindow('/');
              }
            })
          );
        });
      `;
      const blob = new Blob([swCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      navigator.serviceWorker.register(url)
        .then(() => console.log('Inline service worker registered successfully.'))
        .catch(err => console.warn('Service worker registration failed:', err));
    }
  }, []);

  // --- Trigger Alarm alert in-app overlay AND platform notification ---
  const triggerPopupNotification = (med: Medicine, time: string, date: string, snoozeId?: string) => {
    const alarmId = `${med.id}_${date}_${time.replace(':', '')}`;
    
    // Set active in-app ringing alert
    setActiveAlarm({
      id: alarmId,
      medId: med.id,
      medName: med.name,
      dosage: med.dosage,
      type: med.type,
      colorTag: med.colorTag,
      time,
      date,
      snoozeHistoryId: snoozeId
    });

    // Send Browser Standard Notification
    if (('Notification' in window) && Notification.permission === 'granted') {
      try {
        const title = `Medication Reminder: ${med.name}`;
        const options: NotificationOptions = {
          body: `Target Dose: ${med.dosage}. Notes: ${med.notes || 'None'}`,
          icon: 'https://cdn-icons-png.flaticon.com/512/1047/1047612.png',
          tag: `med-dose-${med.id}-${time}`,
          requireInteraction: true,
          silent: !settings.soundEnabled,
        };
        
        // Use service worker to send or standard window constructor
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then(reg => {
            reg.showNotification(title, options);
          });
        } else {
          new Notification(title, options);
        }
      } catch (err) {
        console.error('Desktop Notification failure:', err);
      }
    }
  };

  // --- Dose Logging Functions ---
  const handleMarkTaken = (medicineId: string, time: string, dateStr: string, fromSnoozeId?: string) => {
    const med = medicines.find(m => m.id === medicineId);
    if (!med) return;

    // Save snapshot for undo
    const oldMedicines = [...medicines];
    const oldHistory = [...history];

    // 1. Decrement pill count for inventory refill tracking
    const updatedMedicines = medicines.map(m => {
      if (m.id === medicineId) {
        return {
          ...m,
          currentCount: Math.max(0, m.currentCount - 1)
        };
      }
      return m;
    });
    setMedicines(updatedMedicines);

    // 2. Add or update dose history log
    let updatedHistory = [...history];
    
    if (fromSnoozeId) {
      // If it is responding to a previously snoozed item, replace it in timeline
      updatedHistory = history.map(h => {
        if (h.id === fromSnoozeId) {
          return {
            ...h,
            status: 'taken' as const,
            actionTimestamp: Date.now()
          };
        }
        return h;
      });
    } else {
      // Standard regular slot
      const existingIdx = history.findIndex(h => 
        h.medicineId === medicineId && h.date === dateStr && h.scheduledTime === time
      );

      const newItem: DoseHistoryItem = {
        id: `h_${medicineId}_${dateStr}_${time.replace(':', '')}`,
        profileId: activeProfileId,
        medicineId,
        medicineName: med.name,
        dosage: med.dosage,
        type: med.type,
        colorTag: med.colorTag,
        scheduledTime: time,
        date: dateStr,
        status: 'taken',
        actionTimestamp: Date.now()
      };

      if (existingIdx > -1) {
        updatedHistory[existingIdx] = newItem;
      } else {
        updatedHistory.unshift(newItem);
      }
    }

    setHistory(updatedHistory);
    setActiveAlarm(null);

    // Trigger toast notification with dynamic message and undo handler
    setToast({
      id: `toast_taken_${medicineId}_${Date.now()}`,
      message: `${med.name} (${med.dosage}) marked as Taken.`,
      undoAction: () => {
        setMedicines(oldMedicines);
        setHistory(oldHistory);
        setToast(null);
      }
    });
  };

  const handleMarkSkipped = (medicineId: string, time: string, dateStr: string, fromSnoozeId?: string) => {
    const med = medicines.find(m => m.id === medicineId);
    if (!med) return;

    // Save snapshot for undo
    const oldMedicines = [...medicines];
    const oldHistory = [...history];

    let updatedHistory = [...history];

    if (fromSnoozeId) {
      updatedHistory = history.map(h => {
        if (h.id === fromSnoozeId) {
          return {
            ...h,
            status: 'skipped' as const,
            actionTimestamp: Date.now()
          };
        }
        return h;
      });
    } else {
      const existingIdx = history.findIndex(h => 
        h.medicineId === medicineId && h.date === dateStr && h.scheduledTime === time
      );

      const newItem: DoseHistoryItem = {
        id: `h_${medicineId}_${dateStr}_${time.replace(':', '')}`,
        profileId: activeProfileId,
        medicineId,
        medicineName: med.name,
        dosage: med.dosage,
        type: med.type,
        colorTag: med.colorTag,
        scheduledTime: time,
        date: dateStr,
        status: 'skipped',
        actionTimestamp: Date.now()
      };

      if (existingIdx > -1) {
        updatedHistory[existingIdx] = newItem;
      } else {
        updatedHistory.unshift(newItem);
      }
    }

    setHistory(updatedHistory);
    setActiveAlarm(null);

    // Trigger toast notification with dynamic message and undo handler
    setToast({
      id: `toast_skipped_${medicineId}_${Date.now()}`,
      message: `${med.name} (${med.dosage}) marked as Skipped.`,
      undoAction: () => {
        setMedicines(oldMedicines);
        setHistory(oldHistory);
        setToast(null);
      }
    });
  };

  const handleSnooze = (medicineId: string, time: string, dateStr: string, minutes: number, fromSnoozeId?: string) => {
    const med = medicines.find(m => m.id === medicineId);
    if (!med) return;

    const snoozedUntilTimestamp = Date.now() + minutes * 60 * 1000;
    let updatedHistory = [...history];

    if (fromSnoozeId) {
      // Update existing snooze entry with a new duration delay
      updatedHistory = history.map(h => {
        if (h.id === fromSnoozeId) {
          return {
            ...h,
            snoozedUntil: snoozedUntilTimestamp,
            actionTimestamp: Date.now()
          };
        }
        return h;
      });
    } else {
      const existingIdx = history.findIndex(h => 
        h.medicineId === medicineId && h.date === dateStr && h.scheduledTime === time
      );

      const newItem: DoseHistoryItem = {
        id: `h_${medicineId}_${dateStr}_${time.replace(':', '')}`,
        profileId: activeProfileId,
        medicineId,
        medicineName: med.name,
        dosage: med.dosage,
        type: med.type,
        colorTag: med.colorTag,
        scheduledTime: time,
        date: dateStr,
        status: 'snoozed',
        actionTimestamp: Date.now(),
        snoozedUntil: snoozedUntilTimestamp
      };

      if (existingIdx > -1) {
        updatedHistory[existingIdx] = newItem;
      } else {
        updatedHistory.unshift(newItem);
      }
    }

    setHistory(updatedHistory);
    setActiveAlarm(null);
  };

  const handleRefillMedicine = (medicineId: string) => {
    const updatedMedicines = medicines.map(m => {
      if (m.id === medicineId) {
        return {
          ...m,
          currentCount: m.currentCount + m.refillAmount
        };
      }
      return m;
    });
    setMedicines(updatedMedicines);
  };

  // --- Medicine modal management ---
  const handleOpenAddMedicine = () => {
    setEditingMedicine(null);
    setIsMedicineModalOpen(true);
  };

  const handleOpenEditMedicine = (med: Medicine) => {
    setEditingMedicine(med);
    setIsMedicineModalOpen(true);
  };

  const handleSaveMedicine = (medicineFormData: Omit<Medicine, 'profileId'>) => {
    if (editingMedicine) {
      // Editing existing
      const updatedMedicines = medicines.map(m => {
        if (m.id === editingMedicine.id) {
          return {
            ...m,
            ...medicineFormData,
            profileId: activeProfileId // Ensure correct profile
          } as Medicine;
        }
        return m;
      });
      setMedicines(updatedMedicines);
    } else {
      // Creating new
      const newMed: Medicine = {
        ...medicineFormData,
        profileId: activeProfileId
      } as Medicine;
      setMedicines([...medicines, newMed]);
    }
  };

  const handleDeleteMedicine = (id: string) => {
    if (confirm('Delete this medicine schedule? All future reminders will stop.')) {
      setMedicines(medicines.filter(m => m.id !== id));
      setHistory(history.filter(h => h.medicineId !== id));
    }
  };

  const handleToggleActiveRegimen = (id: string) => {
    const updatedMedicines = medicines.map(m => {
      if (m.id === id) {
        return {
          ...m,
          active: !m.active
        };
      }
      return m;
    });
    setMedicines(updatedMedicines);
  };

  // --- Profile Management ---
  const handleCreateProfile = (name: string, color: string) => {
    const newProfile: Profile = {
      id: `p_${Date.now()}`,
      name,
      avatarColor: color
    };
    setProfiles([...profiles, newProfile]);
    setActiveProfileId(newProfile.id);
  };

  // --- Settings utilities ---
  const handleUpdateSettings = (newSettingsFields: Partial<AppSettings>) => {
    setSettings({
      ...settings,
      ...newSettingsFields
    });
  };

  const handleImportBackup = (backup: { profiles: Profile[]; medicines: Medicine[]; history: DoseHistoryItem[]; settings: AppSettings }) => {
    setProfiles(backup.profiles);
    setMedicines(backup.medicines);
    setHistory(backup.history);
    setSettings(backup.settings);
    // Switch active profile to first profile
    if (backup.profiles.length > 0) {
      setActiveProfileId(backup.profiles[0].id);
    }
  };

  const handleClearAllData = () => {
    localStorage.clear();
    setProfiles(DEFAULT_PROFILES);
    setActiveProfileId('p-self');
    setMedicines(getInitialMedicines());
    setHistory(generateHistoricalData(getInitialMedicines()));
    setSettings(DEFAULT_SETTINGS);
    setActiveTab('today');
    setActiveAlarm(null);
  };

  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row font-sans">
      
      {/* 1. SIDEBAR NAVIGATION FOR DESKTOP */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-850 h-screen sticky top-0 shrink-0 select-none p-5 py-6 justify-between">
        <div className="space-y-6">
          {/* Brand header */}
          <div className="flex items-center gap-2.5 px-2">
            <div className="p-2.5 bg-blue-600 rounded-2xl text-white shadow-xs">
              <Pill className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="font-extrabold text-base text-slate-900 dark:text-slate-105 tracking-tight leading-none font-sans">
                CareReminder
              </h1>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                Dosage Schedule
              </span>
            </div>
          </div>

          {/* Profile Switcher Row */}
          <div className="relative pl-1">
            <button
              onClick={() => setIsProfileSwitcherOpen(!isProfileSwitcherOpen)}
              className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-755 transition-colors bg-slate-50 dark:bg-slate-950/50 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full ${getAvatarColorClass(activeProfile.avatarColor)} flex items-center justify-center font-extrabold text-[10px] shrink-0 uppercase`}>
                  {activeProfile.name[0]}
                </span>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                  {activeProfile.name}
                </span>
              </div>
              <Users className="w-4 h-4 text-slate-400" />
            </button>

            {/* Switcher drop list */}
            {isProfileSwitcherOpen && (
              <div className="absolute top-full left-0 right-0 z-30 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-1.5 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                {profiles.map(p => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActiveProfileId(p.id);
                      setIsProfileSwitcherOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 p-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors text-left ${
                      p.id === activeProfileId
                        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full ${getAvatarColorClass(p.avatarColor)} flex items-center justify-center font-extrabold text-[8px] uppercase shrink-0`}>
                      {p.name[0]}
                    </span>
                    <span className="truncate">{p.name} {p.id === 'p-self' ? '(Self)' : ''}</span>
                  </button>
                ))}
                
                <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1">
                  <button
                    onClick={() => {
                      setIsProfileSwitcherOpen(false);
                      setIsProfileModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 p-2 text-xs font-bold text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg cursor-pointer text-left"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>Add Profile</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Links List */}
          <nav className="space-y-1 pl-1">
            <button
              onClick={() => setActiveTab('today')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'today'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-950 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Today's Schedule</span>
            </button>

            <button
              onClick={() => setActiveTab('medicines')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'medicines'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-55 dark:hover:bg-slate-950 hover:text-slate-905 dark:hover:text-slate-200'
              }`}
            >
              <Pill className="w-4 h-4" />
              <span>Regimens & Cabinets</span>
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-55 dark:hover:bg-slate-950 hover:text-slate-905 dark:hover:text-slate-200'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Adherence Analytics</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-55 dark:hover:bg-slate-950 hover:text-slate-905 dark:hover:text-slate-200'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>App Settings</span>
            </button>
          </nav>
        </div>

        {/* Dark mode trigger & user card */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2 text-xs font-medium text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-850 pt-4">
            <span>Theme Mode</span>
            <button
              onClick={() => handleUpdateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' })}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-950 cursor-pointer text-slate-600 dark:text-slate-300 transition-colors"
            >
              {settings.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* 2. MOBILE TOP NAVIGATION & HEADER */}
      <header className="md:hidden flex items-center justify-between bg-white dark:bg-slate-900 p-4 border-b border-slate-200 dark:border-slate-850 select-none sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-600 text-white rounded-xl">
            <Pill className="w-4 h-4" />
          </div>
          <h1 className="font-extrabold text-sm text-slate-900 dark:text-slate-100 uppercase tracking-wide">
            CareReminder
          </h1>
        </div>

        {/* Profile switches popup */}
        <div className="relative">
          <button
            onClick={() => setIsProfileSwitcherOpen(!isProfileSwitcherOpen)}
            className="flex items-center gap-1 cursor-pointer"
          >
            <span className={`w-8 h-8 rounded-full ${getAvatarColorClass(activeProfile.avatarColor)} flex items-center justify-center font-extrabold text-xs uppercase shadow-xs`}>
              {activeProfile.name[0]}
            </span>
          </button>

          {isProfileSwitcherOpen && (
            <div className="absolute right-0 top-full z-45 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-1.5 space-y-1 min-w-[130px] animate-in fade-in slide-in-from-top-1 duration-150">
              {profiles.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    setActiveProfileId(p.id);
                    setIsProfileSwitcherOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 p-2 rounded-lg text-xs font-semibold cursor-pointer text-left ${
                    p.id === activeProfileId
                      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850'
                  }`}
                >
                  <span className={`w-5 h-5 rounded-full ${getAvatarColorClass(p.avatarColor)} flex items-center justify-center font-extrabold text-[8px] uppercase shrink-0`}>
                    {p.name[0]}
                  </span>
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
              
              <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1">
                <button
                  onClick={() => {
                    setIsProfileSwitcherOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                  className="w-full flex items-center gap-1.5 p-2 text-xs font-bold text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg cursor-pointer text-left"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Add Profile</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* 3. MAIN PAGE CONTENT CONTAINER */}
      <main className="flex-1 p-4 sm:p-8 md:p-10 pb-24 md:pb-10 overflow-y-auto max-w-[1440px] mx-auto w-full">
        <div className={`${activeTab === 'today' || activeTab === 'history' ? 'max-w-6xl' : 'max-w-4xl'} mx-auto space-y-6`}>
          <AnimatePresence mode="wait">
            {activeTab === 'today' && (
              <motion.div
                key="today"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                <ScheduleView
                  medicines={medicines}
                  history={history}
                  currentTime={currentTime}
                  activeProfileId={activeProfileId}
                  onMarkTaken={handleMarkTaken}
                  onMarkSkipped={handleMarkSkipped}
                  onSnooze={handleSnooze}
                  onTriggerAddMedicine={handleOpenAddMedicine}
                  onRefill={handleRefillMedicine}
                />
              </motion.div>
            )}

            {activeTab === 'medicines' && (
              <motion.div
                key="medicines"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                <MedicinesView
                  medicines={medicines}
                  activeProfileId={activeProfileId}
                  onEditMedicine={handleOpenEditMedicine}
                  onDeleteMedicine={handleDeleteMedicine}
                  onToggleActive={handleToggleActiveRegimen}
                  onRefill={handleRefillMedicine}
                  onTriggerAddMedicine={handleOpenAddMedicine}
                />
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                <HistoryView
                  medicines={medicines}
                  history={history}
                  currentTime={currentTime}
                  activeProfileId={activeProfileId}
                />
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                <SettingsView
                  settings={settings}
                  profiles={profiles}
                  medicines={medicines}
                  history={history}
                  onUpdateSettings={handleUpdateSettings}
                  onImportBackup={handleImportBackup}
                  onClearAllData={handleClearAllData}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* 4. FLOATING ACTION BUTTON (FAB) -> Open Add Medicine from any tab */}
      <div className="fixed right-6 bottom-20 md:bottom-6 z-40">
        <button
          onClick={handleOpenAddMedicine}
          className="p-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-lg transition-transform duration-150 active:scale-95 cursor-pointer flex items-center justify-center group shrink-0"
          title="Add Medicine"
        >
          <Plus className="w-6 h-6 transition-transform group-hover:rotate-90" />
        </button>
      </div>

      {/* 5. MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-35 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-850 p-2 flex justify-around select-none shadow-lg">
        <button
          onClick={() => setActiveTab('today')}
          className={`flex flex-col items-center justify-center py-1 flex-1 text-center transition-colors cursor-pointer ${
            activeTab === 'today' ? 'text-blue-500 font-bold' : 'text-stone-450 dark:text-stone-400'
          }`}
        >
          <Calendar className="w-5 h-5 pb-0.5" />
          <span className="text-[10px]">Today</span>
        </button>

        <button
          onClick={() => setActiveTab('medicines')}
          className={`flex flex-col items-center justify-center py-1 flex-1 text-center transition-colors cursor-pointer ${
            activeTab === 'medicines' ? 'text-blue-500 font-bold' : 'text-stone-450 dark:text-stone-400'
          }`}
        >
          <Pill className="w-5 h-5 pb-0.5" />
          <span className="text-[10px]">Cabinet</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center justify-center py-1 flex-1 text-center transition-colors cursor-pointer ${
            activeTab === 'history' ? 'text-blue-500 font-bold' : 'text-stone-450 dark:text-stone-400'
          }`}
        >
          <TrendingUp className="w-5 h-5 pb-0.5" />
          <span className="text-[10px]">Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center py-1 flex-1 text-center transition-colors cursor-pointer ${
            activeTab === 'settings' ? 'text-blue-500 font-bold' : 'text-stone-450 dark:text-stone-400'
          }`}
        >
          <Sliders className="w-5 h-5 pb-0.5" />
          <span className="text-[10px]">Settings</span>
        </button>
      </nav>

      {/* 6. SYSTEM DIALOGS AND ALERTS OVERLAY MODALS */}

      {/* Profile Creation Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSave={handleCreateProfile}
        existingProfiles={profiles}
      />

      {/* Medicine Add/Edit Modal */}
      <MedicineModal
        isOpen={isMedicineModalOpen}
        onClose={() => setIsMedicineModalOpen(false)}
        onSave={handleSaveMedicine}
        editingMedicine={editingMedicine}
      />

      {/* Active ringing/alarm notification alert overlay modal */}
      {activeAlarm && (
        <ActiveReminderAlert
          isOpen={!!activeAlarm}
          medicine={activeAlarm}
          soundEnabled={settings.soundEnabled}
          onTake={() => handleMarkTaken(activeAlarm.medId, activeAlarm.time, activeAlarm.date, activeAlarm.snoozeHistoryId)}
          onSkip={() => handleMarkSkipped(activeAlarm.medId, activeAlarm.time, activeAlarm.date, activeAlarm.snoozeHistoryId)}
          onSnooze={(mins) => handleSnooze(activeAlarm.medId, activeAlarm.time, activeAlarm.date, mins, activeAlarm.snoozeHistoryId)}
        />
      )}

      {/* Action Toast notification with Undo action */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 left-4 right-4 md:bottom-6 md:right-6 md:left-auto md:w-96 z-50 flex items-center justify-between p-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 border border-slate-800 dark:border-slate-250 rounded-2xl shadow-xl space-x-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-1.5 bg-blue-600 dark:bg-blue-50 text-white dark:text-blue-600 rounded-xl shrink-0">
                <Pill className="w-4 h-4 animate-pulse" />
              </div>
              <p className="text-xs font-semibold leading-relaxed truncate">
                {toast.message}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={toast.undoAction}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/15 dark:bg-slate-100 dark:hover:bg-slate-150 text-white dark:text-slate-900 rounded-xl text-[11px] font-extrabold transition-all active:scale-95 cursor-pointer uppercase tracking-wider"
              >
                <Undo className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
