import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, ChevronRight, Send } from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import type { User } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/errorHandling';

interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: any;
}

export function ChatBox({ user, onLogin, quotaExceeded }: { user: User | null, onLogin: () => void, quotaExceeded: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !user) {
      if (!user) setMessages([]);
      return;
    }

    const q = query(collection(db, "messages"), orderBy("timestamp", "asc"), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "messages");
    });

    return () => unsubscribe();
  }, [isOpen, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !user || quotaExceeded) return;

    const text = input.trim();
    setInput("");

    try {
      await addDoc(collection(db, "messages"), {
        text,
        senderId: user.uid,
        senderName: user.displayName || "Anonymous",
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "messages");
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="glass-card w-[350px] h-[450px] mb-4 flex flex-col !p-0 overflow-hidden shadow-2xl border-sky-500/30"
          >
            <div className="bg-sky-600 p-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-bold text-white uppercase tracking-widest">Global Chat</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/70 hover:text-white">
                <ChevronRight className="w-5 h-5 rotate-90" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-black/40">
              {messages.length === 0 && (
                <div className="text-center text-slate-500 text-[10px] mt-10">Belum ada pesan. Mulai percakapan!</div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.senderId === user?.uid ? 'items-end' : 'items-start'}`}>
                  <span className="text-[9px] text-slate-500 mb-1 px-1">{m.senderName}</span>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-xs ${
                    m.senderId === user?.uid 
                      ? 'bg-sky-600 text-white rounded-tr-none' 
                      : 'bg-white/10 text-slate-200 rounded-tl-none border border-white/5'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            {user ? (
              <div className="p-3 bg-black/60 border-t border-white/10 flex gap-2">
                <input 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !quotaExceeded && handleSend()}
                  placeholder={quotaExceeded ? "Chat dinonaktifkan (Quota)" : "Ketik pesan..."}
                  disabled={quotaExceeded}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:opacity-50"
                />
                <button 
                  onClick={handleSend}
                  disabled={quotaExceeded}
                  className="w-10 h-10 bg-sky-600 hover:bg-sky-500 text-white rounded-xl flex items-center justify-center transition-all active:scale-90 disabled:bg-slate-700 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="p-4 bg-black/60 border-t border-white/10 text-center">
                <p className="text-[10px] text-slate-400 mb-2">Login untuk ikut mengobrol</p>
                <button 
                  onClick={onLogin}
                  className="w-full bg-sky-600 hover:bg-sky-500 text-white py-2 rounded-xl text-xs font-bold transition-all"
                >
                  LOGIN DENGAN GOOGLE
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-sky-600 hover:bg-sky-500 text-white rounded-full shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-90 border-4 border-white/10"
      >
        <MessageSquare className={`w-6 h-6 transition-transform ${isOpen ? 'rotate-45' : ''}`} />
      </button>
    </div>
  );
}
