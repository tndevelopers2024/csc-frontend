/**
 * Formats a date value strictly as dd/mm/yyyy.
 */
export function formatDateDDMMYYYY(dateVal, fallback = '') {
  if (!dateVal) return fallback;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return fallback;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Formats a date value strictly as dd/mm/yyyy HH:mm (24h).
 */
export function formatDateTimeDDMMYYYY(dateVal, fallback = '') {
  if (!dateVal) return fallback;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return fallback;
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${formatDateDDMMYYYY(d)} ${hh}:${min}`;
}
