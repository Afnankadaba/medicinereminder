import { Medicine, DoseHistoryItem } from '../types';

/**
 * Returns a list of scheduled dose slots for a specific date (YYYY-MM-DD).
 */
export interface DoseSlot {
  id: string; // medId_date_time
  medicineId: string;
  medicineName: string;
  dosage: string;
  type: string;
  colorTag: string;
  scheduledTime: string; // "HH:MM"
  date: string; // "YYYY-MM-DD"
  status: 'taken' | 'skipped' | 'snoozed' | 'missed' | 'upcoming';
  scheduledDateTime: Date;
  snoozedUntil?: number;
}

export function getDoseSlotsForDate(
  dateStr: string,
  medicines: Medicine[],
  history: DoseHistoryItem[],
  currentTime: Date
): DoseSlot[] {
  const slots: DoseSlot[] = [];
  const startOfSelectedDay = new Date(dateStr + 'T00:00:00');
  
  medicines.forEach(med => {
    // Check if medicine was active on this day
    if (dateStr >= med.startDate && (!med.endDate || dateStr <= med.endDate)) {
      med.times.forEach(time => {
        const [hour, min] = time.split(':').map(Number);
        const scheduledDateTime = new Date(startOfSelectedDay);
        scheduledDateTime.setHours(hour, min, 0, 0);
        
        // Find if there is a historic record
        const historyRecord = history.find(h => 
          h.medicineId === med.id && 
          h.date === dateStr && 
          h.scheduledTime === time
        );
        
        let status: 'taken' | 'skipped' | 'snoozed' | 'missed' | 'upcoming' = 'upcoming';
        let snoozedUntil: number | undefined;
        
        if (historyRecord) {
          if (historyRecord.status === 'taken') {
            status = 'taken';
          } else if (historyRecord.status === 'skipped') {
            status = 'skipped';
          } else if (historyRecord.status === 'snoozed') {
            status = 'snoozed';
            snoozedUntil = historyRecord.snoozedUntil;
          }
        } else {
          // No record found. Let's decide if it's missed, overdue, or upcoming.
          // If the date is strictly in the past, it's missed.
          const isTodayStr = new Date(currentTime).toISOString().split('T')[0] === dateStr;
          
          if (scheduledDateTime.getTime() < currentTime.getTime()) {
            if (isTodayStr) {
              // It's today, but overdue! (within today but past scheduled time by a minute)
              status = 'missed'; // will be displayed as "overdue" if still outstanding
            } else {
              status = 'missed';
            }
          } else {
            status = 'upcoming';
          }
        }
        
        slots.push({
          id: `${med.id}_${dateStr}_${time.replace(':', '')}`,
          medicineId: med.id,
          medicineName: med.name,
          dosage: med.dosage,
          type: med.type,
          colorTag: med.colorTag,
          scheduledTime: time,
          date: dateStr,
          status,
          scheduledDateTime,
          snoozedUntil
        });
      });
    }
  });

  // Sort slots chronologically by time
  return slots.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
}

/**
 * Calculates adherence percentage (taken / (taken + skipped + missed))
 */
export function calculateAdherence(slots: DoseSlot[]): number {
  const relevant = slots.filter(s => s.status === 'taken' || s.status === 'skipped' || s.status === 'missed');
  if (relevant.length === 0) return 0;
  
  const taken = relevant.filter(s => s.status === 'taken').length;
  return Math.round((taken / relevant.length) * 100);
}

/**
 * Calculates the adherence percentage for a single medicine over a duration
 */
export function calculateMedicineAdherence(
  medicine: Medicine,
  history: DoseHistoryItem[],
  daysCount = 30
): number {
  let totalScheduled = 0;
  let takenCount = 0;
  const today = new Date();
  
  for (let i = 0; i < daysCount; i++) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    // Check if active on this day
    if (dateStr >= medicine.startDate && (!medicine.endDate || dateStr <= medicine.endDate)) {
      medicine.times.forEach(time => {
        // Did we scheduled this in the past?
        const [hour, min] = time.split(':').map(Number);
        const scheduledTime = new Date(d);
        scheduledTime.setHours(hour, min, 0, 0);
        
        if (scheduledTime.getTime() < today.getTime()) {
          totalScheduled++;
          
          const record = history.find(h => 
            h.medicineId === medicine.id && 
            h.date === dateStr && 
            h.scheduledTime === time
          );
          
          if (record && record.status === 'taken') {
            takenCount++;
          }
        }
      });
    }
  }
  
  if (totalScheduled === 0) return 100; // Unscheduled yet means clean record
  return Math.round((takenCount / totalScheduled) * 100);
}

/**
 * Calculates the current taken streak of all doses in a row
 */
export function calculateStreak(
  medicines: Medicine[],
  history: DoseHistoryItem[],
  currentTime: Date
): number {
  let streak = 0;
  const activeMedicines = medicines.filter(m => m.active);
  if (activeMedicines.length === 0) return 0;
  
  // Starting from yesterday back to 30 days
  for (let i = 1; i <= 30; i++) {
    const d = new Date(currentTime);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    // Get schedule for that day
    const slots = getDoseSlotsForDate(dateStr, activeMedicines, history, currentTime);
    
    if (slots.length === 0) {
      // No doses scheduled on this day, skip and continue streak
      continue;
    }
    
    // Check if ALL slots for this day were taken
    const allTaken = slots.every(s => s.status === 'taken');
    
    if (allTaken) {
      streak++;
    } else {
      // Streak broken!
      break;
    }
  }
  
  // Check if today is completed or has any failure so far
  const todayStr = new Date(currentTime).toISOString().split('T')[0];
  const todaySlots = getDoseSlotsForDate(todayStr, activeMedicines, history, currentTime);
  
  if (todaySlots.length > 0) {
    const hasTodayFail = todaySlots.some(s => s.status === 'skipped' || s.status === 'missed');
    const allTodayTaken = todaySlots.every(s => s.status === 'taken');
    
    if (allTodayTaken && streak > 0) {
      streak++;
    } else if (hasTodayFail) {
      // today breaks future, but yesterday's streak standing is already captured.
    }
  }
  
  return streak;
}
