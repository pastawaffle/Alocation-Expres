import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { WOData, AllocationResult, StaffConfig } from '../utils/allocation';

interface DashboardViewProps {
  data: WOData[];
  totalWO: number;
  staffList: StaffConfig[];
  allocation: AllocationResult | null;
  allocationEntries: [string, WOData[]][];
  setActiveMenu: (menu: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ 
  data, 
  totalWO, 
  staffList, 
  allocation, 
  allocationEntries, 
  setActiveMenu 
}) => {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card text-center">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Total WO Tersedia</p>
          <h3 className="text-3xl font-black text-sky-400">{data.length}</h3>
        </div>
        <div className="glass-card text-center">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Total Alokasi</p>
          <h3 className="text-3xl font-black text-emerald-400">{totalWO}</h3>
        </div>
        <div className="glass-card text-center">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Staff Aktif</p>
          <h3 className="text-3xl font-black text-white">{staffList.filter(s => s.cluster !== "Offshift").length}</h3>
        </div>
        <div className="glass-card text-center">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Status Sistem</p>
          <h3 className="text-xl font-black text-emerald-500 uppercase tracking-tight">Ready</h3>
        </div>
      </div>

      {allocation ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card border-emerald-500/20">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                Ringkasan Alokasi Terakhir
              </h2>
              <p className="text-xs text-slate-400">Diproses pada: {allocation.timestamp}</p>
            </div>
            <button 
              onClick={() => setActiveMenu("Work Order")}
              className="text-[10px] font-bold text-sky-400 hover:text-sky-300 uppercase tracking-widest border border-sky-400/30 px-3 py-1 rounded-full transition-all"
            >
              Lihat Detail
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {allocationEntries.map(([staff, items]) => (
              <div key={staff} className="bg-black/20 p-3 rounded-xl border border-white/5 flex justify-between items-center">
                <span className="text-xs text-slate-300 truncate mr-2">{staff}</span>
                <span className="text-sm font-bold text-emerald-400">{items.length}</span>
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        <div className="glass-card text-center space-y-4 py-10">
          <div className="w-16 h-16 rounded-full bg-sky-500/10 flex items-center justify-center mx-auto border border-sky-500/20">
            <FileSpreadsheet className="w-8 h-8 text-sky-400" />
          </div>
          <h2 className="text-lg font-bold text-white">Selamat Datang di Dashboard Alokasi</h2>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            Gunakan menu <b>Work Order</b> untuk mengunggah file CSV dan memproses alokasi otomatis. 
            Gunakan menu <b>Staff</b> untuk mengatur cluster masing-masing engineer.
          </p>
        </div>
      )}
    </div>
  );
};
