export function businessToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Dakar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function readMonth(value: string | undefined, today: string) {
  if (value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    const year = Number(value.slice(0, 4));

    if (year >= 2000 && year <= 2100) {
      return value;
    }
  }

  return today.slice(0, 7);
}

export function shiftMonth(month: string, delta: number) {
  const year = Number(month.slice(0, 4));
  const index = Number(month.slice(5, 7)) - 1 + delta;
  const date = new Date(Date.UTC(year, index, 1));
  const nextYear = date.getUTCFullYear();
  const nextMonth = String(date.getUTCMonth() + 1).padStart(2, "0");

  return `${nextYear}-${nextMonth}`;
}

export function monthDays(month: string) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const count = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  return Array.from({ length: count }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    return `${month}-${day}`;
  });
}

export function placeBooking(start: string, end: string, days: string[]) {
  const first = days[0];
  const last = days[days.length - 1];

  if (!first || !last || end < first || start > last) {
    return null;
  }

  const visibleStart = start < first ? first : start;
  const visibleEnd = end > last ? last : end;
  const startIndex = days.indexOf(visibleStart);
  const endIndex = days.indexOf(visibleEnd);

  if (startIndex < 0 || endIndex < startIndex) {
    return null;
  }

  return { startIndex, endIndex };
}

export function assignLanes<T extends { startIndex: number; endIndex: number }>(items: T[]) {
  const sorted = [...items].sort((left, right) => left.startIndex - right.startIndex || left.endIndex - right.endIndex);
  const laneEnds: number[] = [];

  return sorted.map((item) => {
    const openLane = laneEnds.findIndex((end) => end < item.startIndex);
    const lane = openLane === -1 ? laneEnds.length : openLane;
    laneEnds[lane] = item.endIndex;

    return { ...item, lane };
  });
}
