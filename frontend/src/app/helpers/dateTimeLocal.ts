/**
 * Convert between stored ISO times and the value of an
 * <input type="datetime-local">, which is in the browser's own time zone.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** "2027-01-31T21:30" in local time, or "" when there is no date. */
export function toDateTimeLocalValue(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/** ISO time for the server, or null when the input is empty. */
export function fromDateTimeLocalValue(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
