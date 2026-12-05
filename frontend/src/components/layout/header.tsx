"use client";

import { ChevronDown, Menu, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { LanguageMenu } from "@/components/layout/language-menu";
import { apiMutation } from "@/lib/api/client";
import { useSession } from "@/components/providers/session-provider";
import { formatPersonName, initials } from "@/lib/utils";

export function Header({ onMenu }: { onMenu: () => void }) {
  const user = useSession();
  const t = useTranslations();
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

  async function signOut() {
    await apiMutation("/api/auth/logout", "POST");
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border)] bg-white/95 px-4 backdrop-blur md:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          className="grid size-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
          onClick={onMenu}
          aria-label={t("common.search")}
        >
          <Menu className="size-5" />
        </button>
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--accent)] text-white shadow-sm">
            <span className="text-sm font-black tracking-tight">NIS</span>
          </div>
          <span className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
            {t("common.appName")}
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-2.5">
        <LanguageMenu />
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setOpen((value) => !value)}
            className="flex h-11 items-center gap-2.5 rounded-xl border border-transparent px-1.5 hover:border-[var(--border)] hover:bg-slate-50 sm:px-2.5"
          >
            <span className="grid size-8 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white">
              {initials(user.first_name, user.last_name)}
            </span>
            <span className="hidden max-w-36 text-left sm:block">
              <span className="block truncate text-sm font-semibold text-slate-800">
                {user.display_name ??
                  formatPersonName(user.first_name, user.last_name)}
              </span>
              <span className="block truncate text-xs text-slate-500">
                {t(`nav.role.${user.role_code}`)}
              </span>
            </span>
            <ChevronDown className="hidden size-4 text-slate-400 sm:block" />
          </button>
          {open && (
            <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-[var(--border)] bg-white p-2 shadow-xl shadow-slate-900/10">
              <div className="border-b border-slate-100 px-3 py-3">
                <p className="truncate text-sm font-semibold">
                  {user.display_name ??
                    formatPersonName(user.first_name, user.last_name)}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserRound className="size-4" />
                {t("nav.profile")}
              </Link>
              <button
                onClick={signOut}
                className="mt-1 w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50"
              >
                {t("nav.signOut")}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
