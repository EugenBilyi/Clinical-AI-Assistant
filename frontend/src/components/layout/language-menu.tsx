"use client";

import { Check, ChevronDown, Languages } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { localeCodes, localeLabels, locales, type Locale } from "@/i18n/config";

export function LanguageMenu() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function selectLocale(nextLocale: Locale) {
    document.cookie = `NEXT_LOCALE=${nextLocale};path=/;max-age=31536000;samesite=lax`;
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        className="flex h-10 items-center gap-2 rounded-lg border border-[var(--border)] bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={localeLabels[locale]}
      >
        <Languages className="size-4 text-slate-500" />
        <span>{localeCodes[locale]}</span>
        <ChevronDown className="size-3.5 text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-[var(--border)] bg-white p-1.5 shadow-xl shadow-slate-900/10">
          {locales.map((item) => (
            <button
              key={item}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50"
              onClick={() => selectLocale(item)}
            >
              <span>{localeLabels[item]}</span>
              {item === locale && <Check className="size-4 text-[var(--accent)]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
