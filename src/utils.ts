/**
 * Reusable utility helpers for Date Formatting and Core UI Sort Management.
 */

import { RecurringTask } from './types';

/**
 * Formats standard ISO YYYY-MM-DD (with optional HH:MM time) into human-friendly DD/MM/YYYY.
 */
export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  
  // Clean whitespace
  const cleaned = dateStr.trim();
  
  // If we have a space separating date and time (e.g. YYYY-MM-DD HH:MM)
  const parts = cleaned.split(/\s+/);
  const datePart = parts[0];
  const timePart = parts.slice(1).join(' '); // Keep any time components securely

  const dateSegments = datePart.split('-');
  if (dateSegments.length === 3 && dateSegments[0].length === 4) {
    const dd = dateSegments[2];
    const mm = dateSegments[1];
    const yyyy = dateSegments[0];
    const formattedDate = `${dd}/${mm}/${yyyy}`;
    return timePart ? `${formattedDate} ${timePart}` : formattedDate;
  }
  
  return dateStr;
}

/**
 * Custom sorter helper function to sort array list of objects dynamically.
 */
export function sortData<T>(
  data: T[],
  key: string,
  direction: 'asc' | 'desc'
): T[] {
  return [...data].sort((a: any, b: any) => {
    let aVal = a;
    let bVal = b;

    // Resolve nested object path if key contains dots (e.g. "project.name")
    const keyParts = key.split('.');
    for (const part of keyParts) {
      if (aVal != null) aVal = aVal[part];
      if (bVal != null) bVal = bVal[part];
    }

    if (aVal === undefined || aVal === null) return direction === 'asc' ? 1 : -1;
    if (bVal === undefined || bVal === null) return direction === 'asc' ? -1 : 1;

    // Numerical sorting
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return direction === 'asc' ? aVal - bVal : bVal - aVal;
    }

    // String alphabetical sorting (case-insensitive)
    const strA = String(aVal).trim().toLowerCase();
    const strB = String(bVal).trim().toLowerCase();

    if (strA < strB) return direction === 'asc' ? -1 : 1;
    if (strA > strB) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}

/**
 * Calculates the next action date for a recurring task based on its schedule.
 * Returns date string in YYYY-MM-DD format.
 */
export function calculateNextActionDate(task: RecurringTask): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastDate = task.lastTriggeredDate ? new Date(task.lastTriggeredDate.split(' ')[0]) : null;

  if (task.recurrenceType === 'Fixed Days' || task.recurrenceType === 'Fixed Interval') {
    if (task.fixedDays && task.fixedDays.length > 0) {
      const dayNameMap: { [key: string]: number } = {
        'Sun': 0, 'Sunday': 0,
        'Mon': 1, 'Monday': 1,
        'Tue': 2, 'Tuesday': 2,
        'Wed': 3, 'Wednesday': 3,
        'Thu': 4, 'Thursday': 4,
        'Fri': 5, 'Friday': 5,
        'Sat': 6, 'Saturday': 6
      };
      const targetDays = task.fixedDays.map(d => dayNameMap[d]).filter(d => d !== undefined);
      if (targetDays.length > 0) {
        for (let i = 0; i <= 7; i++) {
          const checkDate = new Date(today);
          checkDate.setDate(today.getDate() + i);
          if (targetDays.includes(checkDate.getDay())) {
            if (i === 0 && lastDate && lastDate.toDateString() === today.toDateString()) {
              continue;
            }
            return checkDate.toISOString().split('T')[0];
          }
        }
      }
    }
    const interval = task.frequencyDays || 15;
    const baseDate = lastDate || (task.startDate ? new Date(task.startDate) : today);
    let nextDate = new Date(baseDate);
    if (nextDate <= today && lastDate) {
      nextDate.setDate(nextDate.getDate() + interval);
    }
    if (nextDate < today) {
      while (nextDate < today) {
        nextDate.setDate(nextDate.getDate() + interval);
      }
    }
    return nextDate.toISOString().split('T')[0];
  }

  if (task.recurrenceType === 'Weekly') {
    const dayNameMap: { [key: string]: number } = {
      'Sun': 0, 'Sunday': 0,
      'Mon': 1, 'Monday': 1,
      'Tue': 2, 'Tuesday': 2,
      'Wed': 3, 'Wednesday': 3,
      'Thu': 4, 'Thursday': 4,
      'Fri': 5, 'Friday': 5,
      'Sat': 6, 'Saturday': 6
    };
    const targetDay = dayNameMap[task.weeklyDay || 'Monday'] ?? 1;
    for (let i = 0; i <= 7; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() + i);
      if (checkDate.getDay() === targetDay) {
        if (i === 0 && lastDate && lastDate.toDateString() === today.toDateString()) {
          continue;
        }
        return checkDate.toISOString().split('T')[0];
      }
    }
  }

  if (task.recurrenceType === 'Monthly') {
    const targetDay = task.monthlyDay || 1;
    let targetYear = today.getFullYear();
    let targetMonth = today.getMonth();

    let checkDate = new Date(targetYear, targetMonth, targetDay);
    if (checkDate < today || (checkDate.toDateString() === today.toDateString() && lastDate && lastDate.toDateString() === today.toDateString())) {
      targetMonth += 1;
      checkDate = new Date(targetYear, targetMonth, targetDay);
    }
    return checkDate.toISOString().split('T')[0];
  }

  if (task.recurrenceType === 'Yearly') {
    const parts = (task.yearlyMonthDay || '01-01').split('-');
    const month = Math.max(0, parseInt(parts[0], 10) - 1);
    const day = parseInt(parts[1], 10) || 1;
    let targetYear = today.getFullYear();

    let checkDate = new Date(targetYear, month, day);
    if (checkDate < today || (checkDate.toDateString() === today.toDateString() && lastDate && lastDate.toDateString() === today.toDateString())) {
      targetYear += 1;
      checkDate = new Date(targetYear, month, day);
    }
    return checkDate.toISOString().split('T')[0];
  }

  return today.toISOString().split('T')[0];
}

