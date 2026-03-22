import React, { RefObject } from 'react';
import { FileSpreadsheet, Upload, AlertCircle, Settings, Download, FileText } from 'lucide-react';

interface UploadCardsProps {
  fileInputRef: RefObject<HTMLInputElement>;
  exclusionFileInputRef: RefObject<HTMLInputElement>;
  fileName: string;
  exclusionFileName: string;
  excludedGenIds: Set<string>;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleExclusionUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  processAllocation: () => void;
  dataLength: number;
  isProcessing: boolean;
  allocationExists: boolean;
  downloadCSV: () => void;
  downloadPDF: () => void;
}

export const UploadCards: React.FC<UploadCardsProps> = ({
  fileInputRef,
  exclusionFileInputRef,
  fileName,
  exclusionFileName,
  excludedGenIds,
  handleFileUpload,
  handleExclusionUpload,
  processAllocation,
  dataLength,
  isProcessing,
  allocationExists,
  downloadCSV,
  downloadPDF
}) => {
  return (
    <>
      {/* UPLOAD CARDS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* MAIN WO UPLOAD */}
        <div className="glass-card flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2">
            <FileSpreadsheet className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Data Work Order</h2>
          </div>
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="group border-2 border-dashed border-white/10 hover:border-sky-500/50 bg-black/20 rounded-xl p-4 transition-all cursor-pointer flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform">
              <Upload className="w-6 h-6 text-sky-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-white truncate max-w-[200px]">{fileName || "Pilih file CSV Work Order"}</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Klik untuk upload data utama</p>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv" className="hidden" />
          </div>
        </div>

        {/* EXCLUSION UPLOAD */}
        <div className="glass-card flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-5 h-5 text-amber-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Pengecualian (GenId)</h2>
          </div>
          <div 
            onClick={() => exclusionFileInputRef.current?.click()}
            className={`group border-2 border-dashed ${excludedGenIds.size > 0 ? 'border-amber-500/30 bg-amber-500/5' : 'border-white/10 bg-black/20'} hover:border-amber-500/50 rounded-xl p-4 transition-all cursor-pointer flex items-center gap-4`}
          >
            <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform">
              <Upload className={`w-6 h-6 ${excludedGenIds.size > 0 ? 'text-amber-400' : 'text-slate-400'}`} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-white truncate max-w-[200px]">{exclusionFileName || "Pilih file CSV GenId"}</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">
                {excludedGenIds.size > 0 ? `${excludedGenIds.size} ID dikecualikan` : "Klik untuk upload list pengecualian"}
              </p>
            </div>
            <input type="file" ref={exclusionFileInputRef} onChange={handleExclusionUpload} accept=".csv" className="hidden" />
          </div>
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div className="glass-card flex flex-col md:flex-row items-center justify-center gap-4 mb-5">
        <button
          onClick={processAllocation}
          disabled={!dataLength || isProcessing}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-10 py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-white/5 disabled:text-slate-600 text-white font-bold rounded-xl transition-all shadow-lg active:scale-95"
        >
          {isProcessing ? <Settings className="w-5 h-5 animate-spin" /> : <Settings className="w-5 h-5" />}
          {isProcessing ? "MEMPROSES..." : "PROSES DATA"}
        </button>
        {allocationExists && (
          <div className="flex gap-3 w-full md:w-auto">
            <button
              onClick={downloadCSV}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-4 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-xl transition-all shadow-lg active:scale-95"
            >
              <Download className="w-5 h-5" />
              CSV
            </button>
            <button
              onClick={downloadPDF}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-lg active:scale-95"
            >
              <Download className="w-5 h-5" />
              PDF
            </button>
          </div>
        )}
      </div>
    </>
  );
};
