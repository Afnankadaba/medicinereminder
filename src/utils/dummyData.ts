import { Profile, Medicine, DoseHistoryItem, AppSettings } from '../types';

export const DEFAULT_PROFILES: Profile[] = [
  { id: 'p-self', name: 'Self', avatarColor: 'violet' },
  { id: 'p-mom', name: 'Mom', avatarColor: 'rose' },
  { id: 'p-dad', name: 'Dad', avatarColor: 'amber' }
];

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  defaultSnoozeDurationMin: 5,
  notificationsPermissionRequested: false,
  theme: 'light'
};

export function getInitialMedicines(): Medicine[] {
  return [
    {
      id: 'm1',
      profileId: 'p-self',
      name: 'Metformin',
      dosage: '500 mg',
      type: 'pill',
      frequency: 'twice',
      times: ['08:00', '20:00'],
      startDate: getRandomDateString(-40),
      notes: 'Take with breakfasts and dinner meals',
      colorTag: 'emerald',
      active: true,
      currentCount: 42,
      lowStockThreshold: 14,
      refillAmount: 60
    },
    {
      id: 'm2',
      profileId: 'p-self',
      name: 'Lisinopril',
      dosage: '10 mg',
      type: 'tablet',
      frequency: 'once',
      times: ['08:00'],
      startDate: getRandomDateString(-40),
      notes: 'First thing in the morning',
      colorTag: 'sky',
      active: true,
      currentCount: 9, // triggers low warning since threshold is 10
      lowStockThreshold: 10,
      refillAmount: 30
    },
    {
      id: 'm3',
      profileId: 'p-self',
      name: 'Amoxicillin Antibiotic',
      dosage: '5 ml',
      type: 'liquid',
      frequency: 'thrice',
      times: ['08:00', '14:00', '20:00'],
      startDate: getRandomDateString(-5), // Short course
      endDate: getRandomDateString(4),
      notes: 'Take complete course. Do not skip doses.',
      colorTag: 'rose',
      active: true,
      currentCount: 45,
      lowStockThreshold: 15,
      refillAmount: 150
    },
    {
      id: 'm4',
      profileId: 'p-self',
      name: 'Vitamin D3',
      dosage: '2000 IU',
      type: 'pill',
      frequency: 'once',
      times: ['09:30'],
      startDate: getRandomDateString(-60),
      notes: 'Fat soluble, take with lipids/oils',
      colorTag: 'amber',
      active: true,
      currentCount: 120,
      lowStockThreshold: 20,
      refillAmount: 100
    },
    // Dummy medicines for Mom
    {
      id: 'm-mom-1',
      profileId: 'p-mom',
      name: 'Atorvastatin',
      dosage: '20 mg',
      type: 'tablet',
      frequency: 'once',
      times: ['21:00'],
      startDate: getRandomDateString(-30),
      notes: 'Take before sleep to controller cholesterol production',
      colorTag: 'violet',
      active: true,
      currentCount: 50,
      lowStockThreshold: 15,
      refillAmount: 90
    },
    {
      id: 'm-mom-2',
      profileId: 'p-mom',
      name: 'Synthroid',
      dosage: '75 mcg',
      type: 'pill',
      frequency: 'once',
      times: ['07:00'],
      startDate: getRandomDateString(-30),
      notes: 'Take 30 mins before empty stomach breakfasts',
      colorTag: 'emerald',
      active: true,
      currentCount: 14,
      lowStockThreshold: 10,
      refillAmount: 30
    }
  ];
}

// Helper to get formatted dates
function getRandomDateString(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

export function generateHistoricalData(medicines: Medicine[]): DoseHistoryItem[] {
  const history: DoseHistoryItem[] = [];
  const selfMedicines = medicines.filter(m => m.profileId === 'p-self');
  const momMedicines = medicines.filter(m => m.profileId === 'p-mom');
  
  // Date range: 30 days ago up to yesterday (since today will be interactive!)
  const todayStr = new Date().toISOString().split('T')[0];
  
  const generateProfileHistory = (profileId: string, profileMedicines: Medicine[]) => {
    for (let i = 30; i >= 1; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      profileMedicines.forEach(med => {
        // Check if medicine was active on this day
        if (dateStr >= med.startDate && (!med.endDate || dateStr <= med.endDate)) {
          med.times.forEach(time => {
            const rand = Math.random();
            let status: 'taken' | 'skipped' | null = null;
            
            if (rand < 0.88) {
              status = 'taken';
            } else if (rand < 0.94) {
              status = 'skipped';
            }
            // 6% will be empty (representing "missed" style)
            
            if (status) {
              const [hour, min] = time.split(':').map(Number);
              const scheduleTime = new Date(date);
              scheduleTime.setHours(hour, min, 0, 0);
              
              // Action timestamp slightly varied around the scheduled time
              const delayMins = status === 'taken' ? Math.floor(Math.random() * 40) - 10 : 0; // -10 to +30 mins
              const actionTime = new Date(scheduleTime.getTime() + delayMins * 60 * 1000);
              
              history.push({
                id: `hist_${med.id}_${dateStr}_${time.replace(':', '')}`,
                profileId,
                medicineId: med.id,
                medicineName: med.name,
                dosage: med.dosage,
                type: med.type,
                colorTag: med.colorTag,
                scheduledTime: time,
                date: dateStr,
                status,
                actionTimestamp: actionTime.getTime()
              });
            }
          });
        }
      });
    }
  };

  generateProfileHistory('p-self', selfMedicines);
  generateProfileHistory('p-mom', momMedicines);

  return history;
}
