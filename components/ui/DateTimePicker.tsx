"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

const MONTHS_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
] as const;

const WEEKDAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const;
const QUICK_TIMES = ["09:00", "10:00", "11:00", "14:00", "16:00", "19:00"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function parseValue(val?: string) {
  if (!val || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) return null;
  const [datePart, timePart] = val.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [h, min] = timePart.split(":").map(Number);
  if (
    Number.isNaN(y) ||
    Number.isNaN(m) ||
    Number.isNaN(d) ||
    Number.isNaN(h) ||
    Number.isNaN(min)
  ) {
    return null;
  }
  return { year: y, month: m - 1, day: d, hour: h, minute: min };
}

function formatValue(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
) {
  return `${year}-${pad(month + 1)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}

function formatDisplayFr(val?: string) {
  const p = parseValue(val);
  if (!p) return "";
  const date = new Date(p.year, p.month, p.day, p.hour, p.minute);
  const dayStr = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const cap = dayStr.charAt(0).toUpperCase() + dayStr.slice(1);
  return `${cap} · ${pad(p.hour)} h ${pad(p.minute)}`;
}

function dateKey(year: number, month: number, day: number) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

type DateTimePickerProps = {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  min?: string;
  required?: boolean;
  size?: "sm" | "md";
  placeholder?: string;
};

/**
 * Calendrier & sélecteur d'heure personnalisé à la charte Madéwo
 * (ivoire, bordeaux, or, serif Cormorant Garamond).
 * Produit une valeur au format « YYYY-MM-DDTHH:mm ».
 */
export function DateTimePicker({
  name,
  value,
  defaultValue = "",
  onChange,
  min,
  required,
  size = "md",
  placeholder = "Choisir la date et l'heure",
}: DateTimePickerProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const current = isControlled ? value : internal;

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogId = useId();

  const parsedCurrent = parseValue(current);
  const today = useMemo(() => {
    const d = new Date();
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      key: dateKey(d.getFullYear(), d.getMonth(), d.getDate()),
    };
  }, []);

  const [viewYear, setViewYear] = useState(
    parsedCurrent?.year ?? today.year,
  );
  const [viewMonth, setViewMonth] = useState(
    parsedCurrent?.month ?? today.month,
  );

  const selectedHour = parsedCurrent?.hour ?? 10;
  const selectedMinute = parsedCurrent?.minute ?? 0;

  const minDateKey = useMemo(() => {
    const mp = parseValue(min);
    return mp ? dateKey(mp.year, mp.month, mp.day) : null;
  }, [min]);

  // Synchronise le mois affiché à l'ouverture.
  function toggleOpen() {
    if (!open) {
      const p = parseValue(current);
      if (p) {
        setViewYear(p.year);
        setViewMonth(p.month);
      } else {
        setViewYear(today.year);
        setViewMonth(today.month);
      }
    }
    setOpen((o) => !o);
  }

  // Fermeture au clic extérieur ou Escape.
  useEffect(() => {
    if (!open) return;
    function onDocDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function commit(next: string) {
    if (!isControlled) setInternal(next);
    onChange?.(next);
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function selectDay(day: number) {
    commit(formatValue(viewYear, viewMonth, day, selectedHour, selectedMinute));
  }

  function updateTime(hour: number, minute: number) {
    const base = parsedCurrent ?? {
      year: viewYear,
      month: viewMonth,
      day: today.day,
    };
    const safeH = ((hour % 24) + 24) % 24;
    const safeM = ((minute % 60) + 60) % 60;
    commit(formatValue(base.year, base.month, base.day, safeH, safeM));
  }

  function pickToday() {
    setViewYear(today.year);
    setViewMonth(today.month);
    commit(
      formatValue(
        today.year,
        today.month,
        today.day,
        selectedHour,
        selectedMinute,
      ),
    );
  }

  // Construction de la grille du mois (lundi → dimanche).
  const days = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // getDay() : 0=dimanche, 1=lundi → convertir en 0=lundi..6=dimanche
    const leadingBlanks = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: ({ day: number; key: string } | null)[] = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, key: dateKey(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedKey = parsedCurrent
    ? dateKey(parsedCurrent.year, parsedCurrent.month, parsedCurrent.day)
    : null;
  const display = formatDisplayFr(current);

  return (
    <div ref={rootRef} className="relative w-full">
      {/* Valeur soumise dans les formulaires HTML / Server Actions */}
      {name ? (
        <input type="hidden" name={name} value={current} required={required} />
      ) : null}

      {/* Bouton déclencheur élégant */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls={dialogId}
        className={`flex w-full items-center justify-between gap-2 rounded-field border bg-base-100 text-left transition-all ${
          size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-3.5 text-sm"
        } ${
          open
            ? "border-primary ring-2 ring-primary/15"
            : "border-base-300 hover:border-accent"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <svg
            viewBox="0 0 24 24"
            className="size-4 shrink-0 text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
          </svg>
          <span
            className={`truncate ${
              display ? "font-medium text-base-content" : "text-base-content/45"
            }`}
          >
            {display || placeholder}
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          className={`size-4 shrink-0 text-base-content/50 transition-transform ${
            open ? "rotate-180 text-primary" : ""
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Popover calendrier personnalisé Madéwo */}
      {open ? (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Choisir la date et l'heure"
          className="absolute left-0 z-50 mt-2 w-[min(92vw,324px)] rounded-[1.35rem] border border-accent/55 bg-base-100 p-4 shadow-2xl shadow-primary/15"
        >
          {/* En-tête : Mois & Année en Cormorant Garamond */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Mois précédent"
              className="flex size-8 items-center justify-center rounded-full border border-base-300 bg-base-200/60 text-primary transition-colors hover:border-accent hover:bg-base-200"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <div className="text-center">
              <p className="font-display text-xl font-semibold text-primary">
                {MONTHS_FR[viewMonth]} {viewYear}
              </p>
            </div>

            <button
              type="button"
              onClick={nextMonth}
              aria-label="Mois suivant"
              className="flex size-8 items-center justify-center rounded-full border border-base-300 bg-base-200/60 text-primary transition-colors hover:border-accent hover:bg-base-200"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>

          {/* Filet doré signature */}
          <div className="gold-rule my-2.5 w-full" aria-hidden="true">
            <span className="text-[9px]">◆</span>
          </div>

          {/* Jours de la semaine */}
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold tracking-wider text-base-content/55 uppercase">
            {WEEKDAYS_FR.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>

          {/* Grille des jours */}
          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((cell, idx) => {
              if (!cell) {
                return <span key={`blank-${idx}`} className="size-9" />;
              }
              const isSelected = cell.key === selectedKey;
              const isToday = cell.key === today.key;
              const isDisabled = minDateKey !== null && cell.key < minDateKey;
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => selectDay(cell.day)}
                  className={`flex size-9 items-center justify-center rounded-full text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-primary font-semibold text-primary-content shadow-md shadow-primary/25"
                      : isDisabled
                        ? "cursor-not-allowed text-base-content/25 line-through"
                        : isToday
                          ? "text-primary ring-1 ring-accent hover:bg-base-200"
                          : "text-base-content hover:bg-base-200 hover:text-primary"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Sélecteur d'heure moderne */}
          <div className="mt-3 rounded-2xl border border-base-300 bg-base-200/55 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                Heure
              </span>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center rounded-full border border-base-300 bg-base-100 px-1.5 py-0.5">
                  <button
                    type="button"
                    aria-label="Heure précédente"
                    onClick={() => updateTime(selectedHour - 1, selectedMinute)}
                    className="px-1.5 text-sm font-bold text-primary hover:text-secondary"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {pad(selectedHour)}
                  </span>
                  <button
                    type="button"
                    aria-label="Heure suivante"
                    onClick={() => updateTime(selectedHour + 1, selectedMinute)}
                    className="px-1.5 text-sm font-bold text-primary hover:text-secondary"
                  >
                    +
                  </button>
                </div>
                <span className="font-bold text-accent">:</span>
                <div className="flex items-center rounded-full border border-base-300 bg-base-100 px-1.5 py-0.5">
                  <button
                    type="button"
                    aria-label="Minute précédente"
                    onClick={() => updateTime(selectedHour, selectedMinute - 15)}
                    className="px-1.5 text-sm font-bold text-primary hover:text-secondary"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {pad(selectedMinute)}
                  </span>
                  <button
                    type="button"
                    aria-label="Minute suivante"
                    onClick={() => updateTime(selectedHour, selectedMinute + 15)}
                    className="px-1.5 text-sm font-bold text-primary hover:text-secondary"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Raccourcis horaires typiques de mariage */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_TIMES.map((qt) => {
                const [h, m] = qt.split(":").map(Number);
                const active = selectedHour === h && selectedMinute === m;
                return (
                  <button
                    key={qt}
                    type="button"
                    onClick={() => updateTime(h, m)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-primary text-primary-content"
                        : "border border-base-300 bg-base-100 text-base-content/75 hover:border-accent hover:text-primary"
                    }`}
                  >
                    {qt.replace(":", "h")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pied de calendrier */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={pickToday}
              className="btn btn-ghost btn-xs text-primary"
            >
              Aujourd&apos;hui
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn btn-primary btn-sm rounded-full px-5"
            >
              Confirmer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
