import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX, BellRing, Download, Upload, Trash2, HelpCircle, Check, ShieldCheck, Activity, Key, Sliders, Settings } from 'lucide-react';
import { AppSettings, Profile, Medicine, DoseHistoryItem } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  profiles: Profile[];
  medicines: Medicine[];
  history: DoseHistoryItem[];
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onImportBackup: (backup: { profiles: Profile[]; medicines: Medicine[]; history: DoseHistoryItem[]; settings: AppSettings }) => void;
  onClearAllData: () => void;
}

export default function SettingsView({
  settings,
  profiles,
  medicines,
  history,
  onUpdateSettings,
  onImportBackup,
  onClearAllData
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notificationPermissionState, setNotificationPermissionState] = useState<NotificationPermission>(() => {
    return 'Notification' in window ? Notification.permission : 'denied';
  });
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });

  const handleRequestPermission = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support standard Desktop HTML5 Notifications.');
      return;
    }
    const status = await Notification.requestPermission();
    setNotificationPermissionState(status);
    onUpdateSettings({ notificationsPermissionRequested: true });
  };

  const handleExportBackup = () => {
    try {
      const backupData = {
        profiles,
        medicines,
        history,
        settings,
        exportTimestamp: Date.now(),
        version: '1.0'
      };

      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `medicine-reminder-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to export backup data:', e);
      alert('Failed to generate backup JSON.');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportStatus({ type: null, message: '' });
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const backup = JSON.parse(text);

        // Validation checks
        if (!backup.profiles || !Array.isArray(backup.profiles) ||
            !backup.medicines || !Array.isArray(backup.medicines) ||
            !backup.history || !Array.isArray(backup.history)) {
          throw new Error('Invalid backup file schema: crucial collections are missing.');
        }

        onImportBackup({
          profiles: backup.profiles,
          medicines: backup.medicines,
          history: backup.history,
          settings: backup.settings || settings
        });

        setImportStatus({
          type: 'success',
          message: `Backup imported successfully! Loaded ${backup.profiles.length} profiles, ${backup.medicines.length} medicines and ${backup.history.length} events.`
        });
        
        if (e.target) e.target.value = ''; // Clean input
      } catch (err: any) {
        console.error('Failed to import backup:', err);
        setImportStatus({
          type: 'error',
          message: `Failed to import. Error: ${err.message || 'Malformed JSON format.'}`
        });
        if (e.target) e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const triggerResetPrompt = () => {
    if (confirm('⚠️ Are you absolutely sure you want to delete all medicine schedules, history, and custom profiles? This cannot be undone.')) {
      onClearAllData();
    }
  };

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      {/* Sound Settings */}
      <div className="bg-white dark:bg-stone-900 border border-stone-250 dark:border-stone-850 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <h4 className="font-bold text-stone-850 dark:text-stone-150 text-sm sm:text-base flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-500" />
          General Alerts
        </h4>

        <div className="flex items-center justify-between gap-4 py-1 border-b border-stone-50 dark:border-stone-850 pb-3">
          <div className="space-y-0.5">
            <h5 className="font-bold text-stone-800 dark:text-stone-200 text-xs sm:text-sm">
              Global Sound Synthesis
            </h5>
            <p className="text-[11px] text-stone-500">
              Plays a triple synthesizer beep tone when reminder time arrives
            </p>
          </div>

          <button
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`p-2.5 rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
              settings.soundEnabled
                ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-250 dark:border-blue-900 text-blue-600 dark:text-blue-400 font-semibold'
                : 'border-stone-250 text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-850'
            }`}
          >
            {settings.soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4" />
                <span className="text-xs">Enabled</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                <span className="text-xs">On Mute</span>
              </>
            )}
          </button>
        </div>

        {/* Default Snooze Duration */}
        <div className="flex items-center justify-between gap-4 py-1">
          <div className="space-y-0.5">
            <h5 className="font-bold text-stone-800 dark:text-stone-200 text-xs sm:text-sm">
              Default Snooze Window
            </h5>
            <p className="text-[11px] text-stone-500">
              Minutes to pause alarms when Snooze is clicked from alarms
            </p>
          </div>

          <div className="flex items-center bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-850 rounded-xl p-1 gap-1">
            {([5, 10, 15] as const).map((mins) => {
              const isSelected = settings.defaultSnoozeDurationMin === mins;
              return (
                <button
                  key={mins}
                  onClick={() => onUpdateSettings({ defaultSnoozeDurationMin: mins })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-500 text-white'
                      : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800'
                  }`}
                >
                  {mins} min
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Push Notifications permission */}
      <div className="bg-white dark:bg-stone-900 border border-stone-250 dark:border-stone-850 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <h4 className="font-bold text-stone-850 dark:text-stone-150 text-sm sm:text-base flex items-center gap-2">
          <BellRing className="w-5 h-5 text-emerald-500" />
          Desktop & Mobile Alerts
        </h4>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h5 className="font-bold text-stone-800 dark:text-stone-200 text-xs sm:text-sm">
              HTML5 Push Notification
            </h5>
            <p className="text-[11px] text-stone-500">
              Fires standard system push notification banners for background alarms
            </p>
          </div>

          <div>
            {notificationPermissionState === 'granted' ? (
              <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-3 py-2 rounded-xl border border-emerald-150 dark:border-emerald-900">
                <ShieldCheck className="w-4 h-4" /> Allowed
              </span>
            ) : notificationPermissionState === 'denied' ? (
              <div className="text-right">
                <span className="inline-block text-xs font-bold text-rose-500 bg-rose-50 dark:bg-rose-950/20 px-3 py-1.5 rounded-xl border border-rose-150 dark:border-rose-900/40">
                  Permission Blocked
                </span>
                <p className="text-[9px] text-stone-400 mt-1">Reset site settings to allow notifications.</p>
              </div>
            ) : (
              <button
                onClick={handleRequestPermission}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Allow Notifications
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Backup and Import */}
      <div className="bg-white dark:bg-stone-900 border border-stone-250 dark:border-stone-850 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <h4 className="font-bold text-stone-850 dark:text-stone-150 text-sm sm:text-base flex items-center gap-2">
          <Download className="w-5 h-5 text-amber-500" />
          Cloud Backup & Recovery
        </h4>

        <p className="text-xs text-stone-500 leading-relaxed">
          Maintain standard JSON files to duplicate configurations, medication, histories, or restore settings.
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={handleExportBackup}
            className="flex items-center justify-center gap-1.5 py-3 border border-stone-250 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-55 hover:bg-stone-50 dark:hover:bg-stone-950 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-500" /> Export JSON
          </button>

          <button
            onClick={handleImportClick}
            className="flex items-center justify-center gap-1.5 py-3 border border-stone-250 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-55 hover:bg-stone-50 dark:hover:bg-stone-950 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-500" /> Import JSON
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileImport}
          accept=".json"
          className="hidden"
        />

        {importStatus.type && (
          <div className={`p-3 rounded-xl text-xs font-medium leading-relaxed border ${
            importStatus.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-150 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-50 dark:bg-rose-950/20 border-rose-150 dark:border-rose-900/50 text-rose-600 dark:text-rose-450'
          }`}>
            {importStatus.message}
          </div>
        )}
      </div>

      {/* Dangerous Reset cabinet section */}
      <div className="bg-rose-50/50 dark:bg-rose-950/5 border border-rose-100 dark:border-rose-950/50 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h4 className="font-bold text-rose-700 dark:text-rose-400 text-sm sm:text-base flex items-center gap-2">
            <Trash2 className="w-5 h-5" />
            Dangerous Operations
          </h4>
          <p className="text-[11px] text-stone-500">
            Resets database. Delete active cabinets, clinical histories and custom profiles.
          </p>
        </div>

        <button
          onClick={triggerResetPrompt}
          className="w-full py-3 bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Trash2 className="w-4 h-4" /> Clear All SQLite Local Storage
        </button>
      </div>
    </div>
  );
}
