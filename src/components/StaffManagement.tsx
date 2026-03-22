import React from 'react';
import { motion } from 'motion/react';
import { User as UserIcon } from 'lucide-react';
import { StaffConfig, AllocationResult, CLUSTERS } from '../utils/allocation';

interface StaffManagementProps {
  staffList: StaffConfig[];
  allocation: AllocationResult | null;
  updateStaffCluster: (index: number, newCluster: string) => void;
}

export const StaffManagement: React.FC<StaffManagementProps> = ({ staffList, allocation, updateStaffCluster }) => {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <UserIcon className="w-5 h-5 text-sky-400" />
        <h2 className="text-lg font-bold text-white">Manajemen Staff & Cluster</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staffList.map((staff, idx) => {
          const assignedCount = allocation?.results[staff.name]?.length || 0;
          return (
            <div key={idx} className="flex flex-col gap-2 p-3 bg-black/20 rounded-xl border border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-semibold text-slate-300">{staff.name}</span>
                </div>
                {assignedCount > 0 && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                    {assignedCount} WO
                  </span>
                )}
              </div>
              <select 
                value={staff.cluster}
                onChange={(e) => updateStaffCluster(idx, e.target.value)}
                className="bg-slate-900 border border-white/10 text-xs text-slate-400 p-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all"
              >
                {CLUSTERS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
