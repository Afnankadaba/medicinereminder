export interface ColorTheme {
  bg: string;
  bgLight: string;
  text: string;
  border: string;
  ring: string;
  badge: string;
}

export function getColorTheme(color: string): ColorTheme {
  switch (color) {
    case 'emerald':
      return {
        bg: 'bg-emerald-500',
        bgLight: 'bg-emerald-50/70 dark:bg-emerald-950/15',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-200 dark:border-emerald-900/50',
        ring: 'ring-emerald-500/20',
        badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
      };
    case 'sky':
      return {
        bg: 'bg-sky-500',
        bgLight: 'bg-sky-50/70 dark:bg-sky-950/15',
        text: 'text-sky-600 dark:text-sky-400',
        border: 'border-sky-200 dark:border-sky-900/50',
        ring: 'ring-sky-500/20',
        badge: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300'
      };
    case 'rose':
      return {
        bg: 'bg-rose-500',
        bgLight: 'bg-rose-50/70 dark:bg-rose-950/15',
        text: 'text-rose-600 dark:text-rose-400',
        border: 'border-rose-200 dark:border-rose-900/50',
        ring: 'ring-rose-500/20',
        badge: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
      };
    case 'amber':
      return {
        bg: 'bg-amber-500',
        bgLight: 'bg-amber-50/70 dark:bg-amber-950/15',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-200 dark:border-amber-900/50',
        ring: 'ring-amber-500/20',
        badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
      };
    case 'violet':
      return {
        bg: 'bg-violet-500',
        bgLight: 'bg-violet-50/70 dark:bg-violet-950/15',
        text: 'text-violet-600 dark:text-violet-400',
        border: 'border-violet-200 dark:border-violet-900/50',
        ring: 'ring-violet-500/20',
        badge: 'bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300'
      };
    default:
      return {
        bg: 'bg-indigo-500',
        bgLight: 'bg-indigo-50/70 dark:bg-indigo-950/15',
        text: 'text-indigo-600 dark:text-indigo-400',
        border: 'border-indigo-200 dark:border-indigo-900/50',
        ring: 'ring-indigo-500/20',
        badge: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
      };
  }
}

export function getAvatarColorClass(color: string): string {
  switch (color) {
    case 'rose': return 'bg-rose-500 text-white';
    case 'amber': return 'bg-amber-500 text-white';
    case 'emerald': return 'bg-emerald-500 text-white';
    case 'sky': return 'bg-sky-500 text-white';
    case 'violet': return 'bg-violet-500 text-white';
    default: return 'bg-indigo-500 text-white';
  }
}
