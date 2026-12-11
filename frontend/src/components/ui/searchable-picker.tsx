"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { Input } from "@/components/ui/input";

type PickerOption = {
  id: string;
  label: string;
};

export function SearchablePicker({
  value,
  selectedLabel,
  options,
  search,
  onSearchChange,
  onOpenChange,
  onChange,
  onBlur,
  placeholder,
  invalid,
  loading,
  error,
  inputId,
}: {
  value: string;
  selectedLabel: string;
  options: PickerOption[] | undefined;
  search: string;
  onSearchChange: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder: string;
  invalid: boolean;
  loading: boolean;
  error: boolean;
  inputId?: string;
}) {
  const t = useTranslations();
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    listRef.current?.children.item(activeIndex)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function setExpanded(expanded: boolean) {
    setOpen(expanded);
    onOpenChange?.(expanded);
  }

  function selectOption(id: string) {
    onChange(id);
    onSearchChange("");
    setActiveIndex(0);
    setExpanded(false);
  }

  return (
    <div className="relative">
      <Input
        id={inputId}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-invalid={invalid}
        aria-activedescendant={open && options?.[activeIndex] ? `${listId}-${activeIndex}` : undefined}
        placeholder={placeholder}
        value={open ? search : selectedLabel}
        onFocus={() => setExpanded(true)}
        onClick={() => {
          if (!open) setExpanded(true);
        }}
        onChange={(event) => {
          onSearchChange(event.target.value);
          setActiveIndex(0);
          onChange("");
          setExpanded(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setExpanded(false);
          if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open) {
              setExpanded(true);
            } else if (options?.length) {
              setActiveIndex((index) => Math.min(index + 1, options.length - 1));
            }
          }
          if (event.key === "ArrowUp" && options?.length) {
            event.preventDefault();
            setActiveIndex((index) => Math.max(index - 1, 0));
          }
          if (event.key === "Enter" && open && options?.[activeIndex]) {
            event.preventDefault();
            selectOption(options[activeIndex].id);
          }
        }}
        onBlur={() => {
          setExpanded(false);
          onBlur();
        }}
      />
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {options?.map((option, index) => (
            <li
              key={option.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={value === option.id}
              className={`cursor-pointer px-3 py-2 text-sm hover:bg-slate-100 ${index === activeIndex ? "bg-slate-50" : ""}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.preventDefault();
                selectOption(option.id);
              }}
            >
              {option.label}
            </li>
          ))}
          {loading && <li className="p-3 text-sm text-slate-500">{t("common.loading")}</li>}
          {error && <li className="p-3 text-sm text-red-600">{t("errors.request_error")}</li>}
          {!loading && !error && options?.length === 0 && (
            <li className="p-3 text-sm text-slate-500">{t("common.noResults")}</li>
          )}
        </ul>
      )}
      {!open && error && (
        <p className="mt-1 text-xs text-red-600">{t("errors.request_error")}</p>
      )}
    </div>
  );
}
