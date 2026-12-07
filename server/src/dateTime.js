export function toSqlDateTime(date) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new TypeError('A valid Date is required.');
  }
  return date.toISOString().slice(0, 23).replace('T', ' ');
}
