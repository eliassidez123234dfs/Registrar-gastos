/** Escapa un valor para incluirse de forma segura en una celda CSV. */
export function escapeCSV(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Dispara la descarga de un archivo de texto (CSV o JSON) en el navegador. */
export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([mimeType.includes('csv') ? `\uFEFF${content}` : content], {
    type: mimeType,
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
