// Small helpers that turn data into text for the screen: names, dates, numbers, dropdown choices, search.

/** "Ազգանուն Անուն Հայրանուն" of a person, or "—". */
export const fullName = (person) =>
  person ? [person.lastName, person.firstName, person.middleName].filter(Boolean).join(" ") : "—";

/** "2026-01-15" → "15.01.2026" */
export function formatDate(date) {
  if (!date) return "—";
  const [year, month, day] = date.split("-");
  return `${day}.${month}.${year}`;
}

/** 3.456 → "3.46" (two digits after the point by default); "—" when there is no number. */
export const formatNumber = (number, digits = 2) =>
  typeof number === "number" && !Number.isNaN(number) ? number.toFixed(digits) : "—";

/** { key: "Text" } or { key: { label: "Text" } } → [{ value, label }], the choices of a dropdown. */
export const toSelectOptions = (list) =>
  Object.entries(list).map(([value, text]) => ({ value, label: text.label ?? text }));

/** Search boxes: does the text contain what was typed? (small and capital letters are the same) */
export const textMatches = (text, searchedText) =>
  String(text ?? "")
    .toLowerCase()
    .includes(searchedText.trim().toLowerCase());
