import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function money(value: number) {
  return `${new Intl.NumberFormat('ar-EG').format(value)} جنيه مصري`;
}

export function mediaSrc(value: string) {
  if (!value) return '';
  if (/^(product-\d+\.webp|logo\.webp|fields\.webp)$/.test(value)) return `/${value}`;
  return value;
}
