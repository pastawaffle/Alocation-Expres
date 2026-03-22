import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Settings, AlertCircle, User as UserIcon } from 'lucide-react';

export interface SettingsViewProps {
  onClearData: () => void;
  onResetStaff: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onClearData, onResetStaff }) => {
  const [confirmAction, setConfirmAction] = useState<{type: 'clear_data' | 'reset_staff', message: string} | null>(null);

  const handleConfirm = () => {
    if (!confirmAction) return;
    
    if (confirmAction.type === 'clear_data') {
      onClearData();
    } else if (confirmAction.type === 'reset_staff') {
      onResetStaff();
    }
    setConfirmAction(null);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Settings className="w-5 h-5 text-sky-400" />
        <h2 className="text-lg font-bold text-white">System Settings</h2>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-card border-red-500/20">
          <h3 className="text-red-400 font-bold mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Danger Zone
          </h3>
          <p className="text-slate-400 text-xs mb-4">Menghapus semua data yang tersimpan di browser (Work Order, Pengecualian, dan Alokasi).</p>
          <button 
            onClick={() => setConfirmAction({ type: 'clear_data', message: 'Apakah Anda yakin ingin menghapus semua data?' })}
            className="bg-red-600 hover:bg-red-500 text-white px-6 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
          >
            HAPUS SEMUA DATA
          </button>
        </div>

        <div className="glass-card border-sky-500/20">
          <h3 className="text-sky-400 font-bold mb-2 flex items-center gap-2">
            <UserIcon className="w-4 h-4" />
            Staff Management
          </h3>
          <p className="text-slate-400 text-xs mb-4">Reset daftar staff dan cluster ke pengaturan awal sistem.</p>
          <button 
            onClick={() => setConfirmAction({ type: 'reset_staff', message: 'Reset daftar staff ke pengaturan awal?' })}
            className="bg-sky-600 hover:bg-sky-500 text-white px-6 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
          >
            RESET DAFTAR STAFF
          </button>
        </div>
      </div>

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-slate-900 border border-white/10 p-6 rounded-2xl max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Konfirmasi</h3>
            <p className="text-slate-400 text-sm mb-6">{confirmAction.message}</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-300 hover:bg-white/5 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={handleConfirm}
                className="px-4 py-2 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};
