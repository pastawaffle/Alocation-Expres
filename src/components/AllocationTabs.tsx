import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ChevronRight, AlertCircle } from 'lucide-react';
import { WOData, AllocationResult, getVal } from '../utils/allocation';

interface AllocationTabsProps {
  allocation: AllocationResult;
  allocationEntries: [string, WOData[]][];
  activeTab: number;
  setActiveTab: (index: number) => void;
}

export const AllocationTabs: React.FC<AllocationTabsProps> = ({ allocation, allocationEntries, activeTab, setActiveTab }) => {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card !p-0 overflow-hidden">
      <div className="px-5 py-3 bg-white/5 border-b border-white/10 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">Hasil Alokasi Terakhir</span>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">Diproses: {allocation.timestamp}</span>
      </div>
      <div className="p-4 border-b border-white/10 bg-black/20 flex flex-wrap gap-2">
        {allocationEntries.map(([staff, items], idx) => (
          <div 
            key={staff}
            onClick={() => setActiveTab(idx)}
            className={`px-4 py-2 rounded-full cursor-pointer text-xs font-bold transition-all border ${
              activeTab === idx ? 'bg-sky-500 border-sky-400 text-white' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
            }`}
          >
            {staff} ({items.length})
          </div>
        ))}
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        {allocationEntries[activeTab] && (
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>WO No</th>
                <th>Unit</th>
                <th>Cluster</th>
                <th>Status</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {allocationEntries[activeTab][1].map((d, i) => (
                <tr key={i} className="hover:bg-white/5 transition-colors group">
                  <td className="font-mono">
                    <a 
                      href={`https://liohd.travelio.com/web/workorder-tracing/#${getVal(d, "Wo No", "Work Order No")}&${getVal(d, "Status")}&wono`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-400 hover:text-sky-300 hover:underline flex items-center gap-1"
                    >
                      {getVal(d, "Wo No", "Work Order No") || "-"}
                      <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  </td>
                  <td className="text-slate-300">{getVal(d, "Unit Name", "Unit") || "-"}</td>
                  <td className="text-slate-400">{getVal(d, "Cluster") || "-"}</td>
                  <td>
                    <span className="px-2 py-1 bg-white/10 text-slate-400 text-[9px] font-bold rounded uppercase tracking-tighter">
                      {getVal(d, "Status") || "-"}
                    </span>
                  </td>
                  <td className="text-slate-400 max-w-xs truncate" title={d["Note"]}>
                    {d["Note"] || ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      {allocationEntries[activeTab] && allocationEntries[activeTab][1].length === 0 && (
        <div className="p-20 text-center text-slate-600">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p className="text-sm font-medium opacity-50">Tidak ada alokasi untuk staff ini</p>
        </div>
      )}
    </motion.div>
  );
};
