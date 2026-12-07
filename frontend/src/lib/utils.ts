import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import type { DateFormat } from "@/lib/api/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function formatPersonName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

export function formatDate(
  value: string,
  dateFormat: DateFormat,
): string {
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let year: number;
  let month: number;
  let day: number;

  if (dateOnly) {
    year = Number(dateOnly[1]);
    month = Number(dateOnly[2]);
    day = Number(dateOnly[3]);
  } else {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    year = date.getFullYear();
    month = date.getMonth() + 1;
    day = date.getDate();
  }

  const paddedMonth = String(month).padStart(2, "0");
  const paddedDay = String(day).padStart(2, "0");

  switch (dateFormat) {
    case "DD/MM/YYYY":
      return `${paddedDay}/${paddedMonth}/${year}`;
    case "MM/DD/YYYY":
      return `${paddedMonth}/${paddedDay}/${year}`;
    case "YYYY-MM-DD":
      return `${year}-${paddedMonth}-${paddedDay}`;
    default:
      return `${paddedDay}.${paddedMonth}.${year}`;
  }
}
