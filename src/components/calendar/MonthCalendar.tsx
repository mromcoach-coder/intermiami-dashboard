import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type Cell = { date: Date; inMonth: boolean };

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildMonthGrid(year: number, month: number): Cell[] {
  const first = new Date(year, month, 1);
  const offset = first.getDay(); // Sunday-first grid
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Cell[] = [];
  for (let i = offset - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month, -i), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1].date;
    cells.push({
      date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1),
      inMonth: false,
    });
  }
  return cells;
}

function formatLong(date: Date) {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function MonthCalendar() {
  const today = new Date();
  const [cursor, setCursor] = useState(() => ({
    year: today.getFullYear(),
    month: today.getMonth(),
  }));
  const [selected, setSelected] = useState(() => new Date(today));

  const cells = buildMonthGrid(cursor.year, cursor.month);
  const isCurrentMonth =
    cursor.year === today.getFullYear() && cursor.month === today.getMonth();

  function shift(delta: number) {
    setCursor((c) => {
      const next = new Date(c.year, c.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  function jumpToToday() {
    setCursor({ year: today.getFullYear(), month: today.getMonth() });
    setSelected(new Date(today));
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-foreground">
            {MONTHS[cursor.month]} {cursor.year}
          </h2>
          <div className="flex items-center gap-1">
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={jumpToToday}
                className="mr-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent"
              >
                Today
              </button>
            )}
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shift(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-foreground hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shift(1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-foreground hover:bg-accent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((w) => (
            <span key={w} className="text-[10px] font-semibold uppercase text-muted-foreground">
              {w}
            </span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isToday = sameDay(cell.date, today);
            const isSelected = sameDay(cell.date, selected);
            return (
              <button
                key={cell.date.toISOString()}
                type="button"
                aria-label={formatLong(cell.date)}
                aria-current={isToday ? "date" : undefined}
                onClick={() => setSelected(cell.date)}
                className={`flex h-10 flex-col items-center justify-center rounded-lg text-sm transition-colors ${
                  isSelected
                    ? "bg-primary font-semibold text-primary-foreground"
                    : isToday
                      ? "border border-primary/40 font-semibold text-primary"
                      : cell.inMonth
                        ? "text-foreground hover:bg-accent"
                        : "text-muted-foreground/50 hover:bg-accent"
                }`}
              >
                {cell.date.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h3 className="font-display text-sm font-semibold text-foreground">
          Sessions on {formatLong(selected)}
        </h3>
        <p className="mt-2 text-xs text-muted-foreground">
          No sessions scheduled yet.
        </p>
      </section>
    </div>
  );
}
