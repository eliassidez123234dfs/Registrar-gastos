/** Obtiene la fecha local actual en formato `YYYY-MM-DD`. */
export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Convierte una cadena `YYYY-MM-DD` en un objeto `Date` en zona horaria local. */
export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Formatea un objeto `Date` local a `YYYY-MM-DD`. */
export function toLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Indica si una fecha `YYYY-MM-DD` corresponde a un día entre semana (lunes a viernes). */
export function isWeekdayISO(isoDate: string): boolean {
  const day = parseLocalDate(isoDate).getDay(); // 0 = Dom, 1..5 = Lun..Vie, 6 = Sáb
  return day >= 1 && day <= 5;
}

/** Obtiene el prefijo mensual `YYYY-MM` a partir de una fecha ISO. */
export function getCurrentMonthPrefix(baseDate: string = getTodayISO()): string {
  return baseDate.slice(0, 7);
}

/** Desplaza un prefijo mensual `YYYY-MM` en `delta` meses. */
export function shiftMonthPrefix(monthPrefix: string, delta: number): string {
  const [y, m] = monthPrefix.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Devuelve el nombre legible del mes en español (ej. `Diciembre de 2026`). */
export function formatMonthLabel(monthPrefix: string): string {
  const [y, m] = monthPrefix.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const raw = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/** Formatea una fecha ISO de forma compacta en español (ej. `Lun, 22 dic`). */
export function formatShortDate(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  const formatted = d.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Calcula cuántos días faltan desde `fromISO` hasta `targetISO` (negativo si ya pasó). */
export function daysUntilISO(targetISO: string, fromISO: string = getTodayISO()): number {
  const a = parseLocalDate(fromISO);
  const b = parseLocalDate(targetISO);
  const diffMs = b.getTime() - a.getTime();
  return Math.round(diffMs / 86400000);
}

export interface WeekDayInfo {
  iso: string;
  labelShort: string;
  dayNumber: number;
  isWeekday: boolean;
  isToday: boolean;
}

/** Devuelve los 7 días (Lunes a Domingo) de la semana que contiene `anchorISO`. */
export function getCurrentWeekDays(anchorISO: string = getTodayISO()): WeekDayInfo[] {
  const anchor = parseLocalDate(anchorISO);
  const day = anchor.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);

  const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const today = getTodayISO();

  return dayNames.map((labelShort, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const iso = toLocalISO(d);
    return {
      iso,
      labelShort,
      dayNumber: d.getDate(),
      isWeekday: idx < 5,
      isToday: iso === today,
    };
  });
}
