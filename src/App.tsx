/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, 
  AlertCircle,
  ChevronRight,
  ClipboardCheck,
  Send,
  X,
  MessageSquare,
  MessageCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  onAuthStateChanged, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  serverTimestamp,
  getDocFromServer,
  doc,
  setDoc,
  getDoc,
  writeBatch
} from './firebase';
import type { User } from './firebase';
import {
  INITIAL_STAFF,
  CLUSTERS,
  EXCLUDED_DIC,
  AC_SPECIALISTS_FULL,
  AC_SPECIALISTS_LIMITED,
  PEST_SPECIALISTS,
  StaffConfig,
  WOData,
  AllocationResult,
  getVal,
  parseDate,
  processAllocationLogic
} from './utils/allocation';

import { handleFirestoreError, OperationType } from './utils/errorHandling';
import LZString from 'lz-string';
import { ChatBox } from './components/ChatBox';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { WOGenerator } from './components/WOGenerator';
import { DashboardView } from './components/DashboardView';
import { StaffManagement } from './components/StaffManagement';
import { AllocationTabs } from './components/AllocationTabs';
import { SettingsView } from './components/SettingsView';
import { UploadCards } from './components/UploadCards';
import { SetupStatusIndicator, FatalErrorModal, LoadingOverlay } from './components/StatusIndicators';
import { generateAllocationPDF } from './utils/pdfGenerator';
import { generateAllocationCSV } from './utils/csvGenerator';
import { parseMainCSV, parseExclusionCSV } from './utils/csvParser';

const OWNER_EMAIL = "rezaalmushawwir@gmail.com";

export default function App() {
  const [data, setData] = useState<WOData[]>(() => {
    const saved = localStorage.getItem('wo_data');
    return saved ? JSON.parse(saved) : [];
  });
  const [allocation, setAllocation] = useState<AllocationResult | null>(() => {
    const saved = localStorage.getItem('wo_allocation');
    return saved ? JSON.parse(saved) : null;
  });
  const [headers, setHeaders] = useState<string[]>(() => {
    const saved = localStorage.getItem('wo_headers');
    return saved ? JSON.parse(saved) : [];
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileName, setFileName] = useState<string | null>(() => {
    return localStorage.getItem('wo_fileName');
  });
  const [exclusionFileName, setExclusionFileName] = useState<string | null>(() => {
    return localStorage.getItem('wo_exclusionFileName');
  });
  const [excludedGenIds, setExcludedGenIds] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('wo_exclusions');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });
  const [staffList, setStaffList] = useState<StaffConfig[]>(() => {
    const saved = localStorage.getItem('wo_staffList');
    return saved ? JSON.parse(saved) : INITIAL_STAFF;
  });
  const [activeTab, setActiveTab] = useState<number>(() => {
    const saved = localStorage.getItem('wo_activeTab');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [activeMenu, setActiveMenu] = useState<string>(() => {
    return localStorage.getItem('wo_activeMenu') || "Work Order";
  });
  const [woInput, setWoInput] = useState("");
  const [generatedText, setGeneratedText] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [fatalError, setFatalError] = useState<any>(null);
  const [configError, setConfigError] = useState<boolean>(false);
  const [authConfigError, setAuthConfigError] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'error' | 'success'} | null>(null);
  const lastSavedRef = useRef<string>("");

  const showToast = (message: string, type: 'error' | 'success' = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Load shared data from Firestore on login
  useEffect(() => {
    if (!user) return;

    setIsLoading(true);
    const docRef = doc(db, "system", "config");
    
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data();
        
        const updateStateAndRef = (newData: any, newAlloc: any) => {
          setData(newData);
          setAllocation(newAlloc);
          if (userData.headers) setHeaders(userData.headers);
          if (userData.excludedGenIds) setExcludedGenIds(new Set(userData.excludedGenIds));
          if (userData.staffList) setStaffList(userData.staffList);
          if (userData.fileName) setFileName(userData.fileName);
          if (userData.exclusionFileName) setExclusionFileName(userData.exclusionFileName);
          
          const payload = {
            data: LZString.compressToUTF16(JSON.stringify(newData)),
            headers: userData.headers || headers,
            excludedGenIds: userData.excludedGenIds || Array.from(excludedGenIds),
            staffList: userData.staffList || staffList,
            fileName: userData.fileName || fileName,
            exclusionFileName: userData.exclusionFileName || exclusionFileName,
            allocation: newAlloc ? LZString.compressToUTF16(JSON.stringify(newAlloc)) : null,
            isCompressed: true,
            isDataTooLarge: false,
            dataChunks: 0,
            allocationChunks: 0
          };
          lastSavedRef.current = JSON.stringify(payload);
        };

        if (userData.isDataTooLarge) {
          const fetchChunks = async () => {
            try {
              let fullDataStr = "";
              for (let i = 0; i < (userData.dataChunks || 0); i++) {
                const chunkSnap = await getDoc(doc(db, "system", `config_data_${i}`));
                if (chunkSnap.exists()) fullDataStr += chunkSnap.data().chunk;
              }
              const newData = fullDataStr ? JSON.parse(LZString.decompressFromUTF16(fullDataStr) || "[]") : [];
              
              let fullAllocStr = "";
              for (let i = 0; i < (userData.allocationChunks || 0); i++) {
                const chunkSnap = await getDoc(doc(db, "system", `config_allocation_${i}`));
                if (chunkSnap.exists()) fullAllocStr += chunkSnap.data().chunk;
              }
              const newAlloc = fullAllocStr ? JSON.parse(LZString.decompressFromUTF16(fullAllocStr) || "null") : null;
              
              updateStateAndRef(newData, newAlloc);
            } catch (err) {
              console.error("Error fetching chunks:", err);
            }
          };
          fetchChunks();
        } else {
          let newData = [];
          let newAlloc = null;
          if (userData.isCompressed) {
            newData = userData.data ? JSON.parse(LZString.decompressFromUTF16(userData.data) || "[]") : [];
            newAlloc = userData.allocation ? JSON.parse(LZString.decompressFromUTF16(userData.allocation) || "null") : null;
          } else {
            newData = userData.data || [];
            newAlloc = userData.allocation || null;
          }
          updateStateAndRef(newData, newAlloc);
        }
      }
      setIsLoading(false);
    }, (error) => {
      console.error("Error loading shared data:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (errorMessage.includes("Quota limit exceeded") || errorMessage.includes("resource-exhausted") || errorMessage.includes("quota-exceeded")) {
        setQuotaExceeded(true);
      }
      try {
        handleFirestoreError(error, OperationType.GET, "system/config");
      } catch (e) {
        // Error already logged by handleFirestoreError
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Save data to Firestore (debounced) - ONLY for owner
  useEffect(() => {
    if (!user || isLoading || !user.email || user.email.toLowerCase() !== OWNER_EMAIL.toLowerCase()) return;

    const timeoutId = setTimeout(async () => {
      try {
        const compressedData = LZString.compressToUTF16(JSON.stringify(data));
        const compressedAllocation = allocation ? LZString.compressToUTF16(JSON.stringify(allocation)) : null;

        const payload = {
          data: compressedData,
          headers,
          excludedGenIds: Array.from(excludedGenIds),
          staffList,
          fileName,
          exclusionFileName,
          allocation: compressedAllocation,
          isCompressed: true,
          isDataTooLarge: false,
          dataChunks: 0,
          allocationChunks: 0
        };

        const payloadStr = JSON.stringify(payload);
        if (payloadStr === lastSavedRef.current) return;

        const CHUNK_SIZE = 400000;
        const dataChunksCount = compressedData ? Math.ceil(compressedData.length / CHUNK_SIZE) : 0;
        const allocChunksCount = compressedAllocation ? Math.ceil(compressedAllocation.length / CHUNK_SIZE) : 0;

        if (dataChunksCount > 1 || allocChunksCount > 1) {
          console.log("Payload large, chunking data...");
          
          const smallPayload = {
            data: null,
            headers,
            excludedGenIds: Array.from(excludedGenIds),
            staffList,
            fileName,
            exclusionFileName,
            allocation: null,
            isCompressed: true,
            isDataTooLarge: true,
            dataChunks: dataChunksCount,
            allocationChunks: allocChunksCount
          };
          
          const batch = writeBatch(db);
          const mainDocRef = doc(db, "system", "config");
          batch.set(mainDocRef, { ...smallPayload, lastUpdated: serverTimestamp() }, { merge: true });
          
          for (let i = 0; i < dataChunksCount; i++) {
            const chunkRef = doc(db, "system", `config_data_${i}`);
            batch.set(chunkRef, { chunk: compressedData.substring(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE) });
          }
          
          for (let i = 0; i < allocChunksCount; i++) {
            const chunkRef = doc(db, "system", `config_allocation_${i}`);
            batch.set(chunkRef, { chunk: compressedAllocation.substring(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE) });
          }
          
          await batch.commit();
          lastSavedRef.current = payloadStr;
          return;
        }

        const docRef = doc(db, "system", "config");
        await setDoc(docRef, {
          ...payload,
          lastUpdated: serverTimestamp()
        }, { merge: true });
        
        lastSavedRef.current = payloadStr;
      } catch (error) {
        console.error("Error saving shared data:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (errorMessage.includes("Quota limit exceeded") || errorMessage.includes("resource-exhausted") || errorMessage.includes("quota-exceeded")) {
          setQuotaExceeded(true);
        }
        try {
          handleFirestoreError(error, OperationType.WRITE, "system/config");
        } catch (e) {
          // Error already logged by handleFirestoreError
        }
      }
    }, 15000); // Save after 15 seconds of inactivity

    return () => clearTimeout(timeoutId);
  }, [data, headers, excludedGenIds, staffList, fileName, exclusionFileName, allocation, user, isLoading]);

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    const handleFatalError = (e: any) => setFatalError(e.detail);
    const handleShowToast = (e: any) => showToast(e.detail.message, e.detail.type);
    
    window.addEventListener('firestore-quota-exceeded', handleQuotaExceeded);
    window.addEventListener('firestore-fatal-error', handleFatalError);
    window.addEventListener('show-toast', handleShowToast);

    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        setConfigError(false);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (errorMessage.includes("Quota limit exceeded") || errorMessage.includes("resource-exhausted") || errorMessage.includes("quota-exceeded")) {
          setQuotaExceeded(true);
        } else if(errorMessage.includes('the client is offline') || errorMessage.includes('permission-denied')) {
          console.error("Please check your Firebase configuration. ");
          setConfigError(true);
        }
      }
    }
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => {
      window.removeEventListener('firestore-quota-exceeded', handleQuotaExceeded);
      window.removeEventListener('firestore-fatal-error', handleFatalError);
      window.removeEventListener('show-toast', handleShowToast);
      unsubscribe();
    };
  }, []);

  const handleLogin = async () => {
    try {
      setLoginError(null);
      setAuthConfigError(false);
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.code === 'auth/configuration-not-found') {
        setAuthConfigError(true);
      }
      setLoginError(error.message || "Failed to login");
    }
  };

  const handleLogout = () => {
    auth.signOut();
    // Reset state to initial values
    setData([]);
    setAllocation(null);
    setHeaders([]);
    setFileName(null);
    setExclusionFileName(null);
    setExcludedGenIds(new Set());
    setStaffList(INITIAL_STAFF);
    setActiveTab(0);
    setActiveMenu("Work Order");
    setWoInput("");
    setGeneratedText("");
    setQuotaExceeded(false);
  };

  const handleClearData = () => {
    setData([]);
    setAllocation(null);
    setHeaders([]);
    setFileName(null);
    setExclusionFileName(null);
    setExcludedGenIds(new Set());
    setActiveTab(0);
    setActiveMenu("Work Order");
    setWoInput("");
    setGeneratedText("");
    
    // Explicitly clear local storage keys
    localStorage.removeItem('wo_data');
    localStorage.removeItem('wo_headers');
    localStorage.removeItem('wo_exclusions');
    localStorage.removeItem('wo_fileName');
    localStorage.removeItem('wo_exclusionFileName');
    localStorage.removeItem('wo_allocation');
    
    showToast("Semua data berhasil dihapus.");
  };

  const handleResetStaff = () => {
    setStaffList(INITIAL_STAFF);
    localStorage.removeItem('wo_staffList');
    showToast("Daftar staff berhasil direset.");
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const exclusionFileInputRef = useRef<HTMLInputElement>(null);

  // PERSISTENCE - Local Storage (Fast)
  useEffect(() => {
    if (isLoading) return;

    const saveToLocal = (key: string, value: any) => {
      try {
        if (value === null || value === undefined) {
          localStorage.removeItem(key);
        } else if (value instanceof Set) {
          localStorage.setItem(key, JSON.stringify(Array.from(value)));
        } else {
          localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
        }
      } catch (e) {
        console.warn(`Failed to save ${key} to localStorage:`, e);
      }
    };

    const timeoutId = setTimeout(() => {
      saveToLocal('wo_data', data);
      saveToLocal('wo_headers', headers);
      saveToLocal('wo_exclusions', excludedGenIds);
      saveToLocal('wo_staffList', staffList);
      saveToLocal('wo_fileName', fileName);
      saveToLocal('wo_exclusionFileName', exclusionFileName);
      saveToLocal('wo_allocation', allocation);
      saveToLocal('wo_activeTab', activeTab.toString());
      saveToLocal('wo_activeMenu', activeMenu);
    }, 1000); // Save to local storage after 1 second of inactivity

    return () => clearTimeout(timeoutId);
  }, [data, headers, excludedGenIds, fileName, exclusionFileName, staffList, allocation, activeTab, activeMenu, isLoading]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    parseMainCSV(
      file,
      (parsedData, parsedHeaders) => {
        setData(parsedData);
        setHeaders(parsedHeaders);
      },
      (error) => {
        console.error("Error parsing CSV:", error);
        showToast("Gagal membaca file CSV. Pastikan format benar.");
      }
    );
  };

  const handleExclusionUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExclusionFileName(file.name);
    parseExclusionCSV(
      file,
      (ids) => {
        setExcludedGenIds(ids);
      },
      (error) => {
        console.error("Error parsing exclusion CSV:", error);
        showToast("Gagal membaca file pengecualian.");
      }
    );
  };

  const updateStaffCluster = (index: number, cluster: string) => {
    const newList = [...staffList];
    newList[index].cluster = cluster;
    setStaffList(newList);
  };

  const processAllocation = () => {
    if (data.length === 0) {
      showToast("Pilih file CSV terlebih dahulu!");
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      const resultStaff = processAllocationLogic(data, staffList, excludedGenIds);

      setAllocation({
        results: resultStaff,
        timestamp: new Date().toLocaleString('id-ID', { 
          dateStyle: 'medium', 
          timeStyle: 'short' 
        })
      });
      setIsProcessing(false);
      setActiveTab(0);
    }, 800);
  };

  const downloadCSV = () => {
    if (!allocation) return;
    generateAllocationCSV(allocation, headers);
  };

  const downloadPDF = () => {
    if (!allocation) return;
    generateAllocationPDF(allocation);
  };

  const totalWO = allocation ? (Object.values(allocation.results) as WOData[][]).reduce((acc, curr) => acc + curr.length, 0) : 0;
  
  const allocationEntries = useMemo(() => {
    if (!allocation) return [];
    return (Object.entries(allocation.results) as [string, WOData[]][])
      .sort((a, b) => a[0].localeCompare(b[0]));
  }, [allocation]);

  // Safety check for activeTab
  useEffect(() => {
    if (allocationEntries.length > 0 && activeTab >= allocationEntries.length) {
      setActiveTab(0);
    }
  }, [allocationEntries.length, activeTab]);

  const processWOGen = () => {
    const lines = woInput.split('\n');
    let currentEng = '';
    let data: Record<string, string[]> = {};
    let unitSet: Record<string, Set<string>> = {};

    lines.forEach(line => {
      line = line.trim();
      if (line.includes('|') && line.includes('row')) {
        currentEng = line.split('|')[0].trim();
        data[currentEng] = [];
        unitSet[currentEng] = new Set();
      }

      if (line.includes('Non In-House Note') && currentEng) {
        const match = line.match(/@(.+)/);
        if (match) {
          const lokasi = match[1].trim();
          const unitMatch = lokasi.match(/(Unit\s*\d+|#\d+|No\.\s*\d+)/i);
          const unit = unitMatch ? unitMatch[0] : lokasi;

          if (!unitSet[currentEng].has(unit)) {
            unitSet[currentEng].add(unit);
            data[currentEng].push("- " + lokasi);
          }
        }
      }
    });

    let text = "";
    for (let eng in data) {
      if (data[eng].length > 0) {
        text += `Eng.Name : ${eng}\n\n`;
        text += data[eng].join('\n') + '\n\n';
      }
    }
    setGeneratedText(text || "Data tidak valid");
  };

  const sendWA = () => {
    if (!generatedText || generatedText === "Data tidak valid") {
      showToast("Generate dulu!");
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(generatedText)}`, '_blank');
  };

  return (
    <div className="relative min-h-screen">
      <div className="overlay" />
      
      <div className="flex relative z-10">
        <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

        {/* MAIN */}
        <div className="flex-1 p-5 custom-scrollbar overflow-y-auto h-screen relative">
          
          {/* Toast Notification */}
          {toast && (
            <div className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-lg shadow-lg text-sm font-bold text-white transition-all ${
              toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
            }`}>
              {toast.message}
            </div>
          )}

          {/* Setup Status Indicator */}
          <SetupStatusIndicator configError={configError} authConfigError={authConfigError} />
          <LoadingOverlay isLoading={isLoading} />
          <FatalErrorModal fatalError={fatalError} />

          {quotaExceeded && (
            <div className="mb-5 p-4 bg-amber-500/20 border border-amber-500/50 rounded-xl flex items-center gap-4">
              <AlertCircle className="w-6 h-6 text-amber-400" />
              <div>
                <p className="text-sm font-bold text-white">Firestore Quota Terlampaui</p>
                <p className="text-xs text-amber-200/70">Batas tulis harian Firebase telah tercapai. Perubahan Anda mungkin tidak tersimpan di cloud hari ini. Silakan coba lagi besok.</p>
              </div>
              <button onClick={() => setQuotaExceeded(false)} className="ml-auto text-amber-400 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="max-w-6xl mx-auto">
            
            {/* HEADER */}
            <Header 
              user={user} 
              isLoading={isLoading} 
              quotaExceeded={quotaExceeded} 
              handleLogin={handleLogin} 
              handleLogout={handleLogout} 
            />

            {/* UPLOAD CARDS */}
            <UploadCards 
              fileInputRef={fileInputRef} 
              exclusionFileInputRef={exclusionFileInputRef} 
              fileName={fileName} 
              exclusionFileName={exclusionFileName} 
              excludedGenIds={excludedGenIds} 
              handleFileUpload={handleFileUpload} 
              handleExclusionUpload={handleExclusionUpload} 
              processAllocation={processAllocation} 
              dataLength={data.length} 
              isProcessing={isProcessing} 
              allocationExists={!!allocation} 
              downloadCSV={downloadCSV} 
              downloadPDF={downloadPDF} 
            />

            {/* WO GENERATOR TOOL */}
            {activeMenu === "WO Generator" && (
              <WOGenerator 
                woInput={woInput} 
                setWoInput={setWoInput} 
                generatedText={generatedText} 
                processWOGen={processWOGen} 
                sendWA={sendWA} 
              />
            )}

            {/* DASHBOARD VIEW */}
            {activeMenu === "Dashboard" && (
              <DashboardView 
                data={data} 
                totalWO={totalWO} 
                staffList={staffList} 
                allocation={allocation} 
                allocationEntries={allocationEntries} 
                setActiveMenu={setActiveMenu} 
              />
            )}

            {/* STAFF MANAGEMENT */}
            {activeMenu === "Staff" && (
              <StaffManagement 
                staffList={staffList} 
                allocation={allocation} 
                updateStaffCluster={updateStaffCluster} 
              />
            )}

            {/* ALLOCATION TABS & TABLES */}
            {activeMenu === "Work Order" && allocation && (
              <AllocationTabs 
                allocation={allocation} 
                allocationEntries={allocationEntries} 
                activeTab={activeTab} 
                setActiveTab={setActiveTab} 
              />
            )}

            {/* SETTINGS VIEW */}
            {activeMenu === "Settings" && (
              <SettingsView 
                onClearData={handleClearData} 
                onResetStaff={handleResetStaff} 
              />
            )}

            {/* EMPTY STATE */}
            {!allocation && activeMenu === "Work Order" && (
              <div className="flex flex-col items-center justify-center py-32 text-slate-600">
                <AlertCircle className="w-16 h-16 mb-4 opacity-10" />
                <p className="text-lg font-medium opacity-30">Silahkan upload dan proses data CSV</p>
              </div>
            )}

          </div>
        </div>
      </div>
      <ChatBox user={user} onLogin={handleLogin} quotaExceeded={quotaExceeded} />
    </div>
  );
}