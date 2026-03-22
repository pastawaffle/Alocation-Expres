export const INITIAL_STAFF = [
  { name: "Asep Asa", cluster: "RI 4 - Cikarang - Karawang" },
  { name: "badarudin.eng", cluster: "RI 4 - Cikarang - Karawang" },
  { name: "Irfan Ardiansyah", cluster: "RI 4 - Cikarang - Karawang" },
  { name: "Muhammad Afif Hisbullah", cluster: "RI 4 - Cikarang - Karawang" },
  { name: "Dicky.ario", cluster: "RI 4 - Bekasi" },
  { name: "Muhamad Yadid", cluster: "RI 4 - Bekasi" },
  { name: "Asri Pane", cluster: "RI 4 - Bekasi" },
  { name: "wildhan.eng", cluster: "RI 4 - Bekasi" },
  { name: "mayritno.eng", cluster: "RI 4 - Bekasi" },
  { name: "Kamim", cluster: "RI 4 - Bekasi" },
  { name: "IDEA", cluster: "RI 4 - Bekasi" }
];

export const CLUSTERS = [
  "RI 4 - Cikarang - Karawang",
  "RI 4 - Bekasi",
  "Offshift"
];

export const EXCLUDED_DIC = [
  "orm",
  "traveliomart",
  "admin inventory",
  "-",
  "technical auditor",
  "operational"
];

export const AC_SPECIALISTS_FULL = ["Kamim", "IDEA"];
export const AC_SPECIALISTS_LIMITED = ["mayritno.eng", "Muhamad Yadid"];
export const PEST_SPECIALISTS = ["wildhan.eng"];

export interface StaffConfig {
  name: string;
  cluster: string;
}

export interface WOData {
  [key: string]: any;
}

export interface AllocationResult {
  results: { [staff: string]: WOData[] };
  timestamp: string;
}

// Helper to get value from WOData with case-insensitive key
export const getVal = (item: WOData, ...keys: string[]) => {
  for (const key of keys) {
    // Exact match
    if (item[key] !== undefined) return item[key];
    // Case-insensitive match
    const foundKey = Object.keys(item).find(k => k.toLowerCase() === key.toLowerCase());
    if (foundKey) return item[foundKey];
  }
  return "";
};

export const parseDate = (dateStr: string | undefined): Date | null => {
  if (!dateStr) return null;
  let d = new Date(dateStr);
  if (!isNaN(d.getTime())) return d;

  const parts = dateStr.split(/[/-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    } else {
      d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
    }
    if (!isNaN(d.getTime())) return d;
  }
  return null;
};

export const processAllocationLogic = (
  data: WOData[],
  staffList: StaffConfig[],
  excludedGenIds: Set<string>
): Record<string, WOData[]> => {
  const resultStaff: Record<string, WOData[]> = {};
  staffList.forEach(s => resultStaff[s.name] = []);
  resultStaff["Unassigned"] = []; // For WOs with no matching staff in their cluster

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  // 1. Categorize all WOs by Cluster and Type
  const clusterPools: Record<string, { ac: WOData[], pest: WOData[], normal: WOData[] }> = {};
  let totalValidWOs = 0;

  data.forEach(item => {
    const cluster = getVal(item, "Cluster") || "Unassigned";
    const dic = String(getVal(item, "Department In Charge", "DIC")).toLowerCase().trim();
    const article = String(getVal(item, "Wo Article", "Article")).toLowerCase();
    const assignDateStr = getVal(item, "Assign Date");
    const note = String(getVal(item, "Note")).trim();
    const genId = String(getVal(item, "GenId", "Work Order ID", "Work Order Id")).trim();
    
    if (excludedGenIds.has(genId)) return;
    if (EXCLUDED_DIC.includes(dic)) return;

    const handoverKeywords = ["serah terima", "outstanding unit", "pengecekan wo outstanding"];
    const normalizedNote = note.replace(/\s+/g, ' ').toLowerCase();
    if (handoverKeywords.some(kw => normalizedNote.includes(kw))) return;

    const assignDate = parseDate(assignDateStr);
    if (assignDate && assignDate > today) return;

    totalValidWOs++;
    if (!clusterPools[cluster]) {
      clusterPools[cluster] = { ac: [], pest: [], normal: [] };
    }

    const acArticles = ["air conditioner - split", "air conditioner - casset", "air conditioner - split duct", "drain ac"];
    const isAC = acArticles.some(a => article.includes(a));

    if (isAC) {
      clusterPools[cluster].ac.push({ ...item });
    } else if (article.includes("pest control")) {
      clusterPools[cluster].pest.push({ ...item });
    } else {
      clusterPools[cluster].normal.push({ ...item });
    }
  });

  // 2. Identify staff by cluster and role
  const activeStaff = staffList.filter(s => s.cluster !== "Offshift");
  const MAX_WO_PER_STAFF = 20; // Max WO 15 s/d 20

  const staffByCluster: Record<string, { 
    acFull: string[], 
    acLimited: string[], 
    pest: string[], 
    normal: string[] 
  }> = {};

  const staffAssignedUnits: Record<string, Set<string>> = {};
  staffList.forEach(s => staffAssignedUnits[s.name] = new Set());

  activeStaff.forEach(staff => {
    if (!staffByCluster[staff.cluster]) {
      staffByCluster[staff.cluster] = { acFull: [], acLimited: [], pest: [], normal: [] };
    }
    
    if (AC_SPECIALISTS_FULL.includes(staff.name)) {
      staffByCluster[staff.cluster].acFull.push(staff.name);
      // Vendor AC (Kamim, IDEA) ONLY do AC WOs, so they are NOT added to normal
    } else if (AC_SPECIALISTS_LIMITED.includes(staff.name)) {
      staffByCluster[staff.cluster].acLimited.push(staff.name);
      staffByCluster[staff.cluster].normal.push(staff.name);
    } else if (PEST_SPECIALISTS.includes(staff.name)) {
      staffByCluster[staff.cluster].pest.push(staff.name);
      staffByCluster[staff.cluster].normal.push(staff.name);
    } else {
      staffByCluster[staff.cluster].normal.push(staff.name);
    }
  });

  // 3. Load Weight Helper
  const getWeightedLoad = (staffName: string) => {
    return resultStaff[staffName].reduce((acc, wo) => {
      const art = String(getVal(wo, "Wo Article", "Article")).toLowerCase();
      if (art.includes("air conditioner") || art.includes("drain ac")) return acc + 1.5;
      if (art.includes("pest control")) return acc + 1.2;
      return acc + 1.0;
    }, 0);
  };

  // 4. Allocation Helper with Unit Grouping
  const pickFromPool = (pool: WOData[], staffName: string, maxUnits = 6) => {
    if (pool.length === 0) return null;
    
    const assignedUnits = staffAssignedUnits[staffName];
    
    // Priority 1: Existing Unit
    let idx = pool.findIndex(wo => assignedUnits.has(getVal(wo, "Unit Name", "Unit")));
    
    // Priority 2: New Unit (only if under maxUnits)
    if (idx === -1 && assignedUnits.size < maxUnits) {
      idx = 0; 
    }

    if (idx !== -1) {
      const wo = pool.splice(idx, 1)[0];
      const unit = getVal(wo, "Unit Name", "Unit");
      assignedUnits.add(unit);
      wo["Engineer"] = staffName;
      wo["Note"] = wo["Note"] || "";
      return wo;
    }
    return null;
  };

  // 5. Process each cluster (Strictly within cluster)
  Object.keys(clusterPools).forEach(cluster => {
    const pool = clusterPools[cluster];
    const clusterStaff = staffByCluster[cluster];
    
    // If no active staff for this cluster, move all to Unassigned
    if (!clusterStaff || (clusterStaff.acFull.length === 0 && clusterStaff.acLimited.length === 0 && clusterStaff.pest.length === 0 && clusterStaff.normal.length === 0)) {
      pool.ac.forEach(wo => { wo["Note"] = (wo["Note"] || "") + " (No active staff in cluster)"; resultStaff["Unassigned"].push(wo); });
      pool.pest.forEach(wo => { wo["Note"] = (wo["Note"] || "") + " (No active staff in cluster)"; resultStaff["Unassigned"].push(wo); });
      pool.normal.forEach(wo => { wo["Note"] = (wo["Note"] || "") + " (No active staff in cluster)"; resultStaff["Unassigned"].push(wo); });
      return;
    }

    // A. AC WOs
    const acStaff = [...clusterStaff.acFull, ...clusterStaff.acLimited];
    if (acStaff.length > 0) {
      let safety = 0;
      while (pool.ac.length > 0 && safety < 1000) {
        safety++;
        const availableAcStaff = acStaff.filter(name => resultStaff[name].length < MAX_WO_PER_STAFF);
        if (availableAcStaff.length === 0) break; // All AC staff reached max capacity

        const sortedAcStaff = availableAcStaff
          .map(name => ({
            name,
            load: getWeightedLoad(name),
            acCount: resultStaff[name].filter(wo => {
              const art = String(getVal(wo, "Wo Article", "Article")).toLowerCase();
              return art.includes("air conditioner") || art.includes("drain ac");
            }).length,
            isLimited: clusterStaff.acLimited.includes(name)
          }))
          .sort((a, b) => {
            // Prefer staff who are not limited, or if limited, have fewer than 4 AC WOs
            const aCanTakeMore = !a.isLimited || a.acCount < 4;
            const bCanTakeMore = !b.isLimited || b.acCount < 4;
            if (aCanTakeMore && !bCanTakeMore) return -1;
            if (!aCanTakeMore && bCanTakeMore) return 1;
            return a.load - b.load;
          });

        const targetStaff = sortedAcStaff[0].name;
        const wo = pickFromPool(pool.ac, targetStaff, 10);
        if (wo) {
          resultStaff[targetStaff].push(wo);
        } else {
          const forcedWo = pool.ac.shift();
          if (forcedWo) {
            forcedWo["Engineer"] = targetStaff;
            resultStaff[targetStaff].push(forcedWo);
            staffAssignedUnits[targetStaff].add(getVal(forcedWo, "Unit Name", "Unit"));
          }
        }
      }
    }
    
    // If AC WOs remain (no AC staff or all reached max capacity), fallback to normal pool
    while (pool.ac.length > 0) {
      const wo = pool.ac.shift();
      if (wo) pool.normal.push(wo);
    }

    // B. Pest Control WOs
    if (clusterStaff.pest.length > 0) {
      let safety = 0;
      while (pool.pest.length > 0 && safety < 1000) {
        safety++;
        const availablePestStaff = clusterStaff.pest.filter(name => resultStaff[name].length < MAX_WO_PER_STAFF);
        if (availablePestStaff.length === 0) break;

        const sortedPestStaff = availablePestStaff
          .map(name => ({ name, load: getWeightedLoad(name) }))
          .sort((a, b) => a.load - b.load);
        
        const targetStaff = sortedPestStaff[0].name;
        const wo = pickFromPool(pool.pest, targetStaff, 10);
        if (wo) {
          resultStaff[targetStaff].push(wo);
        } else {
          const forcedWo = pool.pest.shift();
          if (forcedWo) {
            forcedWo["Engineer"] = targetStaff;
            resultStaff[targetStaff].push(forcedWo);
            staffAssignedUnits[targetStaff].add(getVal(forcedWo, "Unit Name", "Unit"));
          }
        }
      }
    }
    
    // If pest WOs remain, fallback to normal pool
    while (pool.pest.length > 0) {
      const wo = pool.pest.shift();
      if (wo) pool.normal.push(wo);
    }

    // C. Normal WOs
    if (clusterStaff.normal.length > 0) {
      let safety = 0;
      while (pool.normal.length > 0 && safety < 2000) {
        safety++;
        const availableNormalStaff = clusterStaff.normal.filter(name => resultStaff[name].length < MAX_WO_PER_STAFF);
        if (availableNormalStaff.length === 0) break;

        const sortedNormalStaff = availableNormalStaff
          .map(name => ({ name, load: getWeightedLoad(name) }))
          .sort((a, b) => a.load - b.load);

        const targetStaff = sortedNormalStaff[0].name;
        const wo = pickFromPool(pool.normal, targetStaff, 6);
        
        if (wo) {
          resultStaff[targetStaff].push(wo);
        } else {
          // Force assign if unit matching fails
          const forcedWo = pool.normal.shift();
          if (forcedWo) {
            forcedWo["Engineer"] = targetStaff;
            forcedWo["Note"] = forcedWo["Note"] || "";
            resultStaff[targetStaff].push(forcedWo);
            staffAssignedUnits[targetStaff].add(getVal(forcedWo, "Unit Name", "Unit"));
          }
        }
      }
    }

    // Any remaining normal WOs go to Unassigned (because all normal staff reached max capacity)
    while (pool.normal.length > 0) {
      const wo = pool.normal.shift();
      if (wo) {
        wo["Note"] = (wo["Note"] || "") + " (Overload: All staff reached max capacity)";
        resultStaff["Unassigned"].push(wo);
      }
    }
  });

  // Remove Unassigned if empty
  if (resultStaff["Unassigned"].length === 0) {
    delete resultStaff["Unassigned"];
  }

  return resultStaff;
};
