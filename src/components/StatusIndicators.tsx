import React from 'react';
import { motion } from 'motion/react';
import { AlertCircle, Settings } from 'lucide-react';
import { FirestoreErrorInfo } from '../utils/errorHandling';

export const SetupStatusIndicator = ({ configError, authConfigError }: { configError: boolean, authConfigError: boolean }) => {
  if (!configError && !authConfigError) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-amber-500/10 backdrop-blur-md border border-amber-500/30 p-4 rounded-xl shadow-2xl max-w-sm"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-white">Firebase Setup Required</h3>
            <p className="text-[10px] text-amber-200/70 mt-1 leading-relaxed">
              {authConfigError ? "Google Sign-In is not enabled in your Firebase Console." : "Firestore Database is not initialized or rules are missing."}
            </p>
            <button 
              onClick={() => window.open('https://console.firebase.google.com/project/autolock-dbe22', '_blank')}
              className="mt-2 text-[10px] font-bold text-amber-400 uppercase tracking-widest hover:text-white transition-colors"
            >
              Open Firebase Console
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export const FatalErrorModal = ({ fatalError }: { fatalError: FirestoreErrorInfo | null }) => {
  if (!fatalError) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6">
      <div className="glass-card max-w-md w-full p-8 border-red-500/50">
        <div className="flex items-center gap-3 mb-4 text-red-400">
          <AlertCircle className="w-8 h-8" />
          <h2 className="text-xl font-bold">System Error</h2>
        </div>
        <p className="text-slate-300 text-sm mb-6">
          Terjadi kesalahan pada sistem database. Mohon refresh halaman atau hubungi administrator.
        </p>
        <div className="bg-black/40 rounded-lg p-4 mb-6 overflow-hidden">
          <p className="text-[10px] font-mono text-red-300/70 break-all">
            {JSON.stringify(fatalError, null, 2)}
          </p>
        </div>
        <button 
          onClick={() => window.location.reload()}
          className="w-full bg-red-600 hover:bg-red-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-red-500/20"
        >
          REFRESH HALAMAN
        </button>
      </div>
    </div>
  );
};

export const LoadingOverlay = ({ isLoading }: { isLoading: boolean }) => {
  if (!isLoading) return null;

  return (
    <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Settings className="w-10 h-10 text-sky-400 animate-spin" />
        <p className="text-white font-bold text-sm tracking-widest animate-pulse">SYNCING DATA...</p>
      </div>
    </div>
  );
};
