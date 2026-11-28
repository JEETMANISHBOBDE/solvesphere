import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const numberFormatter = new Intl.NumberFormat("en-US");

/** 12480 -> "12,480" */
export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** 12480 -> "12.5k", 48000 -> "48k" */
export function formatCompact(value: number): string {
  if (value < 1000) return String(value);

  const thousands = value / 1000;
  const rounded =
    thousands >= 100
      ? Math.round(thousands)
      : Math.round(thousands * 10) / 10;

  return `${rounded}k`;
}
