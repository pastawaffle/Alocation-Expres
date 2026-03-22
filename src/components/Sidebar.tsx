import React from 'react';
import { Settings, CheckCircle2, FileSpreadsheet, ClipboardCheck, User as UserIcon } from 'lucide-react';

interface SidebarProps {
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeMenu, setActiveMenu }) => {
  return (
    <div className="sidebar-glass w-[220px] h-screen p-5 hidden lg:flex flex-col sticky top-0">
      <div className="flex items-center gap-3 mb-5">
        <Settings className="w-6 h-6 text-sky-400 animate-spin-slow" />
        <h2 className="text-lg font-bold text-white">WO Dashboard</h2>
      </div>

      <div className="menu mt-5">
        {[
          { name: "Dashboard", icon: <CheckCircle2 className="w-4 h-4" /> },
          { name: "Work Order", icon: <FileSpreadsheet className="w-4 h-4" /> },
          { name: "WO Generator", icon: <ClipboardCheck className="w-4 h-4" /> },
          { name: "Staff", icon: <UserIcon className="w-4 h-4" /> },
          { name: "Settings", icon: <Settings className="w-4 h-4" /> }
        ].map((item) => (
          <div 
            key={item.name}
            onClick={() => setActiveMenu(item.name)}
            className={`menu-item flex items-center gap-3 cursor-pointer ${
              activeMenu === item.name ? 'active' : ''
            }`}
          >
            {item.icon}
            <span className="text-sm">{item.name}</span>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-5 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
            <UserIcon className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <p className="text-xs font-bold text-white">Admin</p>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Enterprise</p>
          </div>
        </div>
      </div>
    </div>
  );
};
