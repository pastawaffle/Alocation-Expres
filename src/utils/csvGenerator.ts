import Papa from 'papaparse';
import { WOData } from './allocation';

export const generateAllocationCSV = (allocation: { results: Record<string, WOData[]>, timestamp: string }, headers: string[]) => {
  if (!allocation) return;
  const flattenedData = (Object.values(allocation.results) as WOData[][]).flat();
  let finalHeaders = [...headers];
  if (!finalHeaders.includes("Engineer")) finalHeaders.push("Engineer");
  if (!finalHeaders.includes("Note")) finalHeaders.push("Note");

  const csvString = Papa.unparse(flattenedData, { columns: finalHeaders });
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Alokasi_WO_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
