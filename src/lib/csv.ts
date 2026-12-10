export type Cell = string | number | null;

const decimal = new Intl.NumberFormat('pt-BR', { useGrouping: false, maximumFractionDigits: 4 });

const escape = (cell: Cell): string => {
  if (cell === null) return '';
  if (typeof cell === 'number') return decimal.format(cell);
  return /[";\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
};

/**
 * Semicolon-separated with decimal commas and a BOM: opens correctly in Excel
 * and LibreOffice configured for pt-BR, the likely audience of the export.
 */
export const toCsv = (rows: readonly (readonly Cell[])[]): string =>
  '﻿' + rows.map((row) => row.map(escape).join(';')).join('\r\n') + '\r\n';

export function downloadText(filename: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  // Revoke on the next task: some browsers start the download asynchronously.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
