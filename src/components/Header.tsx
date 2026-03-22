import React from 'react';
import { User as UserIcon } from 'lucide-react';
import { User } from 'firebase/auth';

interface HeaderProps {
  user: User | null;
  isLoading: boolean;
  quotaExceeded: boolean;
  handleLogin: () => void;
  handleLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, isLoading, quotaExceeded, handleLogin, handleLogout }) => {
  return (
    <div className="header flex justify-between items-center mb-5">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">System Overview</h1>
        <p className="text-slate-400 text-xs">Manajemen alokasi work order otomatis</p>
      </div>
      <div className="flex items-center gap-4">
        {user && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10">
            <div className={`w-1.5 h-1.5 rounded-full ${quotaExceeded ? 'bg-amber-500' : (isLoading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500')}`} />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {quotaExceeded ? 'Local Mode' : (isLoading ? 'Syncing...' : 'Cloud Synced')}
            </span>
          </div>
        )}
        <div className="profile-pill">
          {user ? (
            <button onClick={handleLogout} className="flex items-center gap-2">
              <img src={user.photoURL || ""} alt={user.displayName || ""} className="w-6 h-6 rounded-full border border-sky-500/30" referrerPolicy="no-referrer" />
              <span className="text-xs font-semibold text-white">{user.displayName}</span>
            </button>
          ) : (
            <button onClick={handleLogin} className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-sky-500/20 flex items-center justify-center border border-sky-500/30">
                <UserIcon className="w-3 h-3 text-sky-400" />
              </div>
              <span className="text-xs font-semibold text-white">Login</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
