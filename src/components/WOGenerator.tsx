import React from 'react';
import { motion } from 'motion/react';
import { FileSpreadsheet, Settings, Send, CheckCircle2 } from 'lucide-react';

interface WOGeneratorProps {
  woInput: string;
  setWoInput: (input: string) => void;
  generatedText: string;
  processWOGen: () => void;
  sendWA: () => void;
}

export const WOGenerator: React.FC<WOGeneratorProps> = ({ woInput, setWoInput, generatedText, processWOGen, sendWA }) => {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* INPUT */}
        <div className="glass-card flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2">
            <FileSpreadsheet className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Input Data WO</h2>
          </div>
          <textarea 
            value={woInput}
            onChange={(e) => setWoInput(e.target.value)}
            rows={12}
            className="w-full p-4 rounded-xl border border-white/10 bg-black/20 text-slate-300 font-mono text-sm focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all"
            placeholder="Paste data WO disini..."
          />
          <div className="grid grid-cols-2 gap-3 mt-2">
            <button 
              onClick={processWOGen}
              className="bg-sky-600 hover:bg-sky-500 text-white py-3 rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Settings className="w-4 h-4" />
              GENERATE
            </button>
            <button 
              onClick={sendWA}
              className="bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              KIRIM WA
            </button>
          </div>
        </div>

        {/* RESULT */}
        <div className="glass-card flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Result Output</h2>
          </div>
          <div className="bg-black/40 text-emerald-400 p-4 rounded-xl h-[380px] overflow-auto font-mono text-sm border border-white/5 whitespace-pre-wrap">
            {generatedText || "Output muncul disini..."}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
