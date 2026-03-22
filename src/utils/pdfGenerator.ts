import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { WOData, getVal } from './allocation';

export const generateAllocationPDF = (allocation: { results: Record<string, WOData[]>, timestamp: string }) => {
  if (!allocation) return;
  const doc = new jsPDF();
  const entries = Object.entries(allocation.results);

  entries.forEach(([staff, items], index) => {
    if (items.length === 0) return;
    if (index > 0) doc.addPage();

    doc.setFontSize(16);
    doc.setTextColor(40);
    doc.text(`Work Order Allocation: ${staff}`, 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated on: ${allocation.timestamp}`, 14, 28);

    const tableData = items.map(item => [
      getVal(item, "Wo No", "Work Order No") || "-",
      getVal(item, "Unit Name", "Unit") || "-",
      getVal(item, "Cluster") || "-",
      getVal(item, "Status") || "-",
      getVal(item, "Note") || "-"
    ]);

    autoTable(doc, {
      startY: 35,
      head: [['WO No', 'Unit Name', 'Cluster', 'Status', 'Note']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [14, 165, 233] }, // Sky-500
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 30 },
        1: { cellWidth: 40 },
        2: { cellWidth: 40 },
        3: { cellWidth: 20 },
        4: { cellWidth: 'auto' }
      }
    });
  });

  doc.save(`Alokasi_WO_${new Date().toISOString().split('T')[0]}.pdf`);
};
