"use client";

import { ChevronDown } from "lucide-react";
import {
  forwardRef,
  useState,
  type SelectHTMLAttributes,
} from "react";

import { cn } from "@/lib/utils";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  wrapperClassName?: string;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      className,
      wrapperClassName,
      onBlur,
      onChange,
      onKeyDown,
      onPointerDown,
      ...props
    },
    ref,
  ) {
    const [open, setOpen] = useState(false);

    return (
      <div className={cn("relative w-full", wrapperClassName)}>
        <select
          ref={ref}
          {...props}
          className={cn("form-select pr-10", className)}
          onPointerDown={(event) => {
            setOpen((current) => !current);
            onPointerDown?.(event);
          }}
          onChange={(event) => {
            setOpen(false);
            onChange?.(event);
          }}
          onBlur={(event) => {
            setOpen(false);
            onBlur?.(event);
          }}
          onKeyDown={(event) => {
            if (
              event.key === " " ||
              event.key === "Enter" ||
              (event.altKey && event.key === "ArrowDown")
            ) {
              setOpen(true);
            }
            if (event.key === "Escape") setOpen(false);
            onKeyDown?.(event);
          }}
        />
        <ChevronDown
          className={cn(
            "pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500 transition-transform",
            open && "rotate-180 text-[var(--accent)]",
          )}
          aria-hidden="true"
        />
      </div>
    );
  },
);
