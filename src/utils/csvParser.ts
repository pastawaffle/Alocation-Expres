import Papa from 'papaparse';
import { WOData, getVal } from './allocation';

export const parseMainCSV = (
  file: File, 
  onSuccess: (data: WOData[], headers: string[]) => void, 
  onError: (error: Error) => void
) => {
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (results) => {
      onSuccess(results.data as WOData[], results.meta.fields || []);
    },
    error: (error: any) => {
      onError(error);
    }
  });
};

export const parseExclusionCSV = (
  file: File, 
  onSuccess: (ids: Set<string>) => void, 
  onError: (error: Error) => void
) => {
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (results) => {
      const ids = new Set<string>();
      (results.data as any[]).forEach(row => {
        const id = String(getVal(row, "GenId", "Work Order ID", "Work Order Id")).trim();
        if (id) ids.add(id);
      });
      onSuccess(ids);
    },
    error: (error: any) => {
      onError(error);
    }
  });
};
