export const locales = ["sk", "en", "uk"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "sk";

export const localeLabels: Record<Locale, string> = {
  sk: "Slovenčina",
  en: "English",
  uk: "Українська",
};

export const localeCodes: Record<Locale, string> = {
  sk: "SK",
  en: "EN",
  uk: "UK",
};

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}
