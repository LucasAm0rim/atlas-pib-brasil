export type Cell = string | number | null;

const decimal = new Intl.NumberFormat('pt-BR', { useGrouping: false, maximumFractionDigits: 4 });

const escape = (cell: Cell): string => {
  if (cell === null) return '';
  if (typeof cell === 'number') return decimal.format(cell);
  return /[";\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
};

/**
 * Separado por ponto e vírgula, com vírgula decimal e BOM: abre corretamente no
 * Excel e no LibreOffice em pt-BR, o público provável da exportação.
 */
export const toCsv = (rows: readonly (readonly Cell[])[]): string =>
  '﻿' + rows.map((row) => row.map(escape).join(';')).join('\r\n') + '\r\n';

export function downloadText(filename: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  // Revoga na próxima tarefa: alguns navegadores iniciam o download depois.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
