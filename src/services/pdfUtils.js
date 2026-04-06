import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const COMPANY = {
  name:    'PHOENIX INDUSTRIES MACHINING SOLUTIONS',
  address: 'Sanaswadi, Gat No. 158/1, Near B.U. Bhandari Industrial Estate,\nTal - Shirur, Dist - Pune - 08',
  gstin:   '27AANFP4670Q1ZB',
  phone:   '9545667878',
  email:   'phoenix.industries@ymail.com',
  bank:    'Janaseva Sahkari Bank',
  accNo:   '26021000109',
  ifsc:    'JANA0000026',
  branch:  'Kharadi',
};

const fmt = (n) => parseFloat(n || 0).toFixed(2);
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '-';

function addHeader(doc, title, docNo, docDate) {
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(COMPANY.name, 105, 10, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(COMPANY.address.replace('\n', ' | '), 105, 16, { align: 'center' });
  doc.text(`GSTIN: ${COMPANY.gstin}  |  Ph: ${COMPANY.phone}  |  ${COMPANY.email}`, 105, 21, { align: 'center' });

  // Title band
  doc.setFillColor(234, 88, 12); // orange-600
  doc.rect(0, 28, 210, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(title, 105, 35, { align: 'center' });

  // Doc info
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Doc No: ${docNo}`, 14, 46);
  doc.text(`Date: ${fmtDate(docDate)}`, 150, 46);

  return 50; // y cursor
}

function addClientBox(doc, y, label, client) {
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, 90, 24, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 90, 24);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(label, 17, y + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(client?.name || '-', 17, y + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  const addr = (client?.address || '').substring(0, 60);
  doc.text(addr, 17, y + 16);
  doc.text(`GSTIN: ${client?.gstNo || 'N/A'}`, 17, y + 21);

  return y + 28;
}

function addTotalsBox(doc, y, rows) {
  // rows: [{label, value}]
  const x = 130;
  let cy = y + 4;
  doc.setFillColor(248, 250, 252);
  doc.rect(x - 2, y, 66, rows.length * 7 + 4, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(x - 2, y, 66, rows.length * 7 + 4);

  rows.forEach((row, i) => {
    const isLast = i === rows.length - 1;
    doc.setFont('helvetica', isLast ? 'bold' : 'normal');
    doc.setFontSize(isLast ? 9 : 8);
    doc.setTextColor(isLast ? 15 : 71, isLast ? 23 : 85, isLast ? 42 : 105);
    doc.text(row.label, x + 2, cy);
    doc.text(`Rs.${row.value}`, x + 62, cy, { align: 'right' });
    cy += 7;
  });

  return cy + 6;
}

function addSignature(doc, y) {
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('Prepared By', 20, y + 8);
  doc.text('Verified By', 90, y + 8);
  doc.text(`For ${COMPANY.name}`, 196, y + 8, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('Authorized Signatory', 196, y + 16, { align: 'right' });
}

// ═══════════════════════════════════════
// 1. QUOTATION PDF
// ═══════════════════════════════════════
/*export function downloadQuotationPDF(quotation, client) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addHeader(doc, 'QUOTATION', quotation.quoteNo, quotation.date);

  y = addClientBox(doc, y, 'TO:', client);

  y = addClientBox(doc, y, 'Kind Attn.:', { name: quotation.kindAttn });

  
  y = doc.lastAutoTable.finalY + 6;

  // Operations table if present
  if (quotation.operations?.length) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('OPERATION COSTING', 14, y + 5);
    y += 7;

    autoTable(doc, {
      startY: y,
      head: [['Operation', 'Rate/Hr', 'Time (sec)', 'Amount']],
      body: quotation.operations.map(op => [op.name, fmt(op.ratePerHour), op.timeInSec, `Rs.${fmt(op.amount)}`]),
      theme: 'striped',
      headStyles: { fillColor: [71, 85, 105], fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 3: { halign: 'right' } },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 4;
  }

  const totals = [];
  if (quotation.taxableValue) totals.push({ label: 'Taxable Value', value: fmt(quotation.taxableValue) });
  if (quotation.cgst)         totals.push({ label: 'CGST (9%)',     value: fmt(quotation.cgst) });
  if (quotation.sgst)         totals.push({ label: 'SGST (9%)',     value: fmt(quotation.sgst) });
  if (quotation.igst)         totals.push({ label: 'IGST (18%)',    value: fmt(quotation.igst) });
  if (quotation.grandTotal)   totals.push({ label: 'GRAND TOTAL',   value: fmt(quotation.grandTotal) });

  if (totals.length) addTotalsBox(doc, y, totals);

  addSignature(doc, 265);
  doc.save(`Quotation_${quotation.quoteNo}.pdf`);
}*/

export function downloadQuotationPDF(quotation, client) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let y = addHeader(doc, 'QUOTATION', quotation.quoteNo, quotation.date);

  // 🔹 Client Info
  y = addClientBox(doc, y, 'TO:', client);

  // 🔹 Kind Attn
  if (quotation.kindAttn) {
    y = addClientBox(doc, y, 'Kind Attn.:', { name: quotation.kindAttn });
  }

  // 🔥 INTRO TEXT (instead of part table)
  const partId =
    quotation.partId ||
    quotation.items?.[0]?.partNo ||
    'N/A';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text('Dear Sir/Madam,', 14, y);

  y += 5;

  doc.setFont('helvetica', 'normal');

  const introText = `As per the study report of actual machining time for the part ${partId}, we are pleased to submit our quotation as follows:`;

  const splitText = doc.splitTextToSize(introText, 180);
  doc.text(splitText, 14, y);

  y += (splitText.length * 5) + 6;

  // 🔥 OPERATIONS TABLE
  if (quotation.operations?.length) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('OPERATION COSTING', 14, y);

    y += 4;

    autoTable(doc, {
      startY: y,
      head: [['Operation', 'Rate/Hr (Rs.)', 'Cycle Time (sec)', 'Amount (Rs.)']],
      body: quotation.operations.map(op => {
        const amount =
          op.amount ??
          ((op.ratePerHour || 0) / 3600) *
          (op.timeInSec || 0) *
          (op.qty || 1);

        return [
          op.name || '-',
          fmt(op.ratePerHour || 0),
          op.timeInSec || 0,
          `Rs. ${fmt(amount)}`
        ];
      }),
      theme: 'striped',
      headStyles: {
        fillColor: [71, 85, 105],
        textColor: 255,
        fontSize: 8,
        fontStyle: 'bold'
      },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        3: { halign: 'right' }
      },
      margin: { left: 14, right: 14 },
    });

    y = doc.lastAutoTable.finalY + 6;
  }

  // 🔹 TOTALS SECTION
  const totals = [];

  if (quotation.taxableValue)
    totals.push({ label: 'Taxable Value', value: fmt(quotation.taxableValue) });

  if (quotation.cgst)
    totals.push({ label: 'CGST (9%)', value: fmt(quotation.cgst) });

  if (quotation.sgst)
    totals.push({ label: 'SGST (9%)', value: fmt(quotation.sgst) });

  if (quotation.igst)
    totals.push({ label: 'IGST (18%)', value: fmt(quotation.igst) });

  if (quotation.grandTotal)
    totals.push({ label: 'GRAND TOTAL', value: fmt(quotation.grandTotal) });

  if (totals.length) {
    addTotalsBox(doc, y, totals);
  }

  // 🔹 Signature
  addSignature(doc, 265);

  doc.save(`Quotation_${quotation.quoteNo}.pdf`);
}

// ═══════════════════════════════════════
// 2. PURCHASE ORDER PDF
// ═══════════════════════════════════════
export function downloadPOPDF(po, client, quotation) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addHeader(doc, 'PURCHASE ORDER', po.poNumber, po.poDate);

  // Supplier (us) + Customer side by side
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, 86, 26, 'F');
  doc.rect(110, y, 86, 26, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 86, 26);
  doc.rect(110, y, 86, 26);

  doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(100,116,139);
  doc.text('SUPPLIER:', 17, y + 5);
  doc.text('CUSTOMER (PO From):', 113, y + 5);

  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(15,23,42);
  doc.text(COMPANY.name.substring(0, 40), 17, y + 11);
  doc.text(client?.name || '-', 113, y + 11);

  doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(71,85,105);
  doc.text('Sanaswadi, Tal-Shirur, Pune', 17, y + 16);
  doc.text((client?.address || '').substring(0, 40), 113, y + 16);
  doc.text(`GSTIN: ${COMPANY.gstin}`, 17, y + 21);
  doc.text(`GSTIN: ${client?.gstNo || 'N/A'}`, 113, y + 21);

  y += 30;

  // Meta row
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(30,41,59);
  doc.text(`P.O. No: ${po.poNumber}`, 16, y + 5.5);
  doc.text(`P.O. Date: ${fmtDate(po.poDate)}`, 80, y + 5.5);
  doc.text(`Quotation: ${quotation?.quoteNo || '-'}`, 140, y + 5.5);
  y += 12;

  const items = po.items || [];
  autoTable(doc, {
    startY: y,
    head: [['Sr.', 'Part No', 'Part Description', 'HSN', 'Qty', 'Rate (Rs.)', 'Total']],
    body: items.map((it, i) => [
      i + 1, it.partNo, it.partName, it.hsnCode || '87084000',
      it.qty || '-', fmt(it.unitRate),
      it.qty && it.unitRate ? fmt(it.qty * it.unitRate) : '-'
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    columnStyles: { 5: { halign: 'right' }, 6: { halign: 'right' } },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;
  if (po.notes) {
    doc.setFont('helvetica', 'italic'); doc.setFontSize(7.5); doc.setTextColor(100,116,139);
    doc.text(`Notes: ${po.notes}`, 14, y);
    y += 6;
  }

  addSignature(doc, 265);
  doc.save(`PO_${po.poNumber}.pdf`);
}

// ═══════════════════════════════════════
// 3. CHALLAN PDF  (Material Inward / Outward)
// ═══════════════════════════════════════
export function downloadChallanPDF(inward, client) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addHeader(doc, 'DELIVERY CHALLAN', inward.challanNo, inward.date);

  // Note box
  doc.setFillColor(254, 243, 199);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFont('helvetica', 'italic'); doc.setFontSize(7); doc.setTextColor(120,53,15);
  doc.text(
    'For Movement of goods under Job Work - Rule 4(5)(a) of CENVAT Credit Rules, 2001',
    105, y + 5, { align: 'center' }
  );
  y += 12;

  // Supplier + Factory boxes
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, 86, 28, 'F'); doc.rect(110, y, 86, 28, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 86, 28); doc.rect(110, y, 86, 28);

  doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(100,116,139);
  doc.text('FROM (Manufacturer):', 17, y + 5);
  doc.text('TO (Job Worker / Customer):', 113, y + 5);

  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(15,23,42);
  doc.text(COMPANY.name.substring(0, 38), 17, y + 11);
  doc.text(client?.name || '-', 113, y + 11);

  doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(71,85,105);
  doc.text('Sanaswadi, Gat No. 158/1, Tal-Shirur', 17, y + 16);
  doc.text((client?.address || '').substring(0, 40), 113, y + 16);
  doc.text(`GSTIN: ${COMPANY.gstin}`, 17, y + 21);
  doc.text(`GSTIN: ${client?.gstNo || 'N/A'}`, 113, y + 21);
  doc.text(`State Code: 27`, 17, y + 26);
  y += 32;

  // Challan details row
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(30,41,59);
  doc.text(`Challan No: ${inward.challanNo}`, 16, y + 5.5);
  doc.text(`Date: ${fmtDate(inward.date)}`, 70, y + 5.5);
  doc.text(`Vehicle No: ${inward.vehicleNo || '-'}`, 120, y + 5.5);
  doc.text(`Transport: ${inward.transportName || '-'}`, 158, y + 5.5);
  y += 12;

  autoTable(doc, {
    startY: y,
    head: [['Sr.', 'Part No / Item Code', 'Description', 'UOM', 'Challan Qty', 'Received Qty', 'Short Qty']],
    body: [[
      1, inward.partNo || '-', inward.partName || inward.partNo || '-',
      'NOS', inward.challanQty, inward.receivedQty,
      { content: inward.shortQty, styles: { textColor: inward.shortQty > 0 ? [220, 38, 38] : [22, 163, 74], fontStyle: 'bold' } }
    ]],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8.5 },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 8;

  // Job work return section
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, 182, 40, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 182, 40);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(15,23,42);
  doc.text('TO BE FILLED BY THE PROCESSING FACTORY', 105, y + 6, { align: 'center' });

  const returnFields = [
    '1. Date and time of despatch of finished goods:',
    '2. Quantity despatched (Nos / Weight):',
    '3. Nature of Processing / Manufacturing done:',
    '4. Quality of waste material returned to parent:',
  ];
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(71,85,105);
  returnFields.forEach((f, i) => {
    doc.text(f, 17, y + 13 + i * 7);
    doc.setDrawColor(200, 200, 200);
    doc.line(110, y + 14 + i * 7, 190, y + 14 + i * 7);
  });

  y += 46;
  doc.setFont('helvetica', 'italic'); doc.setFontSize(6.5); doc.setTextColor(148,163,184);
  doc.text(
    'Note: Goods sent to job worker under cover of this challan have to be received back within 180 days.',
    14, y
  );

  addSignature(doc, 265);
  doc.save(`Challan_${inward.challanNo}.pdf`);
}

// ═══════════════════════════════════════
// 4. TAX INVOICE PDF
// ═══════════════════════════════════════
export function downloadInvoicePDF(dispatch, client) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addHeader(doc, 'TAX INVOICE', dispatch.invoiceNo, dispatch.date);

  // Original / Duplicate tag
  doc.setFillColor(234, 88, 12);
  doc.rect(152, y - 10, 44, 6, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(255,255,255);
  doc.text('ORIGINAL FOR BUYER', 174, y - 6.5, { align: 'center' });

  // Supplier + Buyer
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, 86, 30, 'F'); doc.rect(110, y, 86, 30, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 86, 30); doc.rect(110, y, 86, 30);

  doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(100,116,139);
  doc.text('FROM:', 17, y + 5);
  doc.text('TO (Bill & Ship):', 113, y + 5);

  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(15,23,42);
  doc.text(COMPANY.name.substring(0, 38), 17, y + 11);
  doc.text(client?.name || '-', 113, y + 11);

  doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(71,85,105);
  doc.text('Sanaswadi, Gat No. 158/1', 17, y + 16);
  doc.text((client?.address || '').substring(0, 42), 113, y + 16);
  doc.text(`GSTIN: ${COMPANY.gstin}`, 17, y + 21);
  doc.text(`GSTIN: ${client?.gstNo || 'N/A'}`, 113, y + 21);
  doc.text(`State: Maharashtra (27)`, 17, y + 26);
  y += 34;

  // Invoice meta grid
  const meta = [
    ['Tax Invoice No', dispatch.invoiceNo], ['Invoice Date', fmtDate(dispatch.date)],
    ['P.O. No', dispatch.poId?.poNumber || '-'], ['P.O. Date', fmtDate(dispatch.poId?.poDate)],
    ['Challan No', dispatch.challanNo || '-'], ['Challan Date', fmtDate(dispatch.challanDate)],
    ['Vehicle No', dispatch.vehicleNo || '-'], ['Transport', dispatch.transport || '-'],
  ];
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, 182, 18, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 182, 18);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(30,41,59);
  meta.forEach((m, i) => {
    const col = i % 2 === 0 ? 0 : 92;
    const row = Math.floor(i / 2);
    doc.setFont('helvetica', 'bold');
    doc.text(m[0] + ':', 16 + col, y + 5 + row * 4.5);
    doc.setFont('helvetica', 'normal');
    doc.text(String(m[1]), 50 + col, y + 5 + row * 4.5);
  });
  y += 22;

  // Items
  const items = dispatch.items || [];
  autoTable(doc, {
    startY: y,
    head: [['Sr.', 'Comp/Item Code', 'Description', 'HSN/ASC', 'Qty', 'Rate', 'Amount']],
    body: items.map((it, i) => [
      i + 1, it.partNo, it.description || it.partName,
      it.hsnCode || '87084000', it.qty, fmt(it.rate), fmt(it.amount)
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8.5 },
    columnStyles: { 5: { halign: 'right' }, 6: { halign: 'right' } },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 4;

  const totals = [
    { label: 'Taxable Value', value: fmt(dispatch.taxableValue) },
  ];
  if (dispatch.cgst) totals.push({ label: 'C GST - 9%',  value: fmt(dispatch.cgst) });
  if (dispatch.sgst) totals.push({ label: 'C GST - 9%',  value: fmt(dispatch.sgst) });
  if (dispatch.igst) totals.push({ label: 'IGST - 18%',  value: fmt(dispatch.igst) });
  totals.push({ label: 'G. TOTAL', value: fmt(dispatch.grandTotal) });

  y = addTotalsBox(doc, y, totals);

  // Amount in words
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(30,41,59);
  doc.text('Amount in Words:', 14, y + 2);
  doc.setFont('helvetica', 'italic');
  doc.text(dispatch.amountInWords || numToWords(dispatch.grandTotal || 0), 14, y + 7);
  y += 12;

  // Bank details
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, 86, 22, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 86, 22);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(30,41,59);
  doc.text('Bank Details:', 17, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${COMPANY.bank}`, 17, y + 10);
  doc.text(`A/c No: ${COMPANY.accNo}`, 17, y + 15);
  doc.text(`IFSC: ${COMPANY.ifsc}  |  Branch: ${COMPANY.branch}`, 17, y + 20);

  addSignature(doc, 265);
  doc.save(`Invoice_${dispatch.invoiceNo}.pdf`);
}

// Simple number to words (for invoice amount)
function numToWords(n) {
  const a = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
    'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const num = Math.round(n);
  if (num === 0) return 'Zero Rupees Only';

  const convert = (n) => {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n/10)] + (n % 10 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n/100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n/1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n/100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n/10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  };

  return 'Rupees ' + convert(num) + ' Only';
}
