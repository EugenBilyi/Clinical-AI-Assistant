"use client";

import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { useSession } from "@/components/providers/session-provider";
import { navForRole } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const user = useSession();
  const pathname = usePathname();
  const t = useTranslations();
  const [collapsed, setCollapsed] = useState(false);

  const content = (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-[var(--border)] bg-white transition-[width] duration-200",
        collapsed ? "w-20" : "w-64",
      )}
    >
      <div className="flex h-16 items-center justify-between px-5">
        {!collapsed && (
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              {t("common.appName")}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {t("nav.ambulatoryCare")}
            </p>
          </div>
        )}
        <button
          onClick={() => setCollapsed((value) => !value)}
          className="hidden size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:grid"
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </button>
        <button
          onClick={onClose}
          className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label={t("common.close")}
        >
          <X className="size-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navForRole(user.role_code).map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              href={item.href}
              key={item.href}
              onClick={onClose}
              title={collapsed ? t(`nav.${item.labelKey}`) : undefined}
              className={cn(
                "group flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-950",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon
                className={cn(
                  "size-5 shrink-0",
                  active
                    ? "text-[var(--accent)]"
                    : "text-slate-400 group-hover:text-slate-600",
                )}
              />
              {!collapsed && <span>{t(`nav.${item.labelKey}`)}</span>}
            </Link>
          );
        })}
      </nav>

      <div className={cn("border-t border-slate-100 p-4", collapsed && "px-3")}>
        {collapsed ? (
          <div className="mx-auto size-2 rounded-full bg-emerald-500" />
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {t("common.appName")}
              </p>
              <p className="text-xs text-slate-400">
                {t("common.localVersion")}
              </p>
            </div>
            <Badge variant="accent">{t(`nav.role.${user.role_code}`)}</Badge>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        {content}
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={onClose}
            aria-label={t("common.close")}
          />
          <div className="relative h-full w-fit shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
}
