// Excel export.

/**
 * Downloads an .xlsx file.
 * rows: [{ "Column title": value, ... }] — the keys of the first row become the column titles.
 * The Excel library is big, so it is loaded only when this function runs.
 */
export async function downloadExcel(fileName, sheetName, rows) {
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.json_to_sheet(rows);

  // Make each column roughly as wide as its longest value.
  const titles = Object.keys(rows[0] ?? {});
  sheet["!cols"] = titles.map((title) => ({
    wch: Math.max(title.length, ...rows.map((row) => String(row[title] ?? "").length)) + 2,
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName.slice(0, 31)); // Excel allows 31 characters
  XLSX.writeFile(workbook, fileName);
}
