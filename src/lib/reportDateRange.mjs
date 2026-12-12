const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseLocalDate(value) {
  if (typeof value !== "string") throw new Error("La période du rapport est invalide.");
  const match = DATE_PATTERN.exec(value);
  if (!match) throw new Error("La période du rapport est invalide.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error("La période du rapport contient une date invalide.");
  }
  return date;
}

export function localDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

export function getUtcDateRange(start, end) {
  const startDate = parseLocalDate(start);
  const endDate = parseLocalDate(end);
  if (startDate.getTime() > endDate.getTime()) {
    throw new Error("La date de début doit être antérieure ou égale à la date de fin.");
  }
  const endExclusive = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() + 1);
  return {
    startInclusive: startDate.toISOString(),
    endExclusive: endExclusive.toISOString()
  };
}
