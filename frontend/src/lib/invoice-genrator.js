import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

export const generateExcelInvoice = (invoiceData) => {
  const wb = XLSX.utils.book_new();

  const subtotal = invoiceData.pricing.subtotal;
  const gst = invoiceData.pricing.gst || Math.round(subtotal * 0.18);
  const cgst = Math.round(gst / 2);
  const sgst = Math.round(gst / 2);

  const headerData = [
    ["GET YOUR PROJECT DONE - TAX INVOICE"],
    ["Engipro Technologies Private Limited"],
    ["GSTIN: 27AABCU9603R1ZM | PAN: AABCU9603R | State Code: 27 (Maharashtra)"],
    ["Innovation & Robotics Hub, Shivaji Nagar, Pune, Maharashtra - 411005"],
    ["Email: support@getyourprojectdone.in | Phone: +91-9699456731 / +91-7030023573"],
    ["Website: www.getyourprojectdone.in"],
    [""],
    ["INVOICE DETAILS"],
    ["Invoice Number:", `INV-${invoiceData.orderId}`],
    ["Order ID:", invoiceData.orderId],
    ["Invoice Date:", invoiceData.orderDate],
    ["Payment Method:", invoiceData.paymentMethod],
    ["Place of Supply:", `${invoiceData.customerInfo.state || "Maharashtra"} (27)`],
    [""],
    ["BILLING & SHIPPING INFORMATION"],
    ["Customer Name:", invoiceData.customerInfo.name],
    ["Email:", invoiceData.customerInfo.email],
    ["Mobile:", invoiceData.customerInfo.mobile],
    ["Address:", invoiceData.customerInfo.address],
    ["City:", invoiceData.customerInfo.city],
    ["State:", invoiceData.customerInfo.state],
    ["Pincode:", invoiceData.customerInfo.pincode],
    [""],
    ["ORDER ITEMS"],
    ["S.No.", "Product Description", "HSN/SAC", "Quantity", "Unit Rate (₹)", "Total (₹)"]
  ];

  invoiceData.items.forEach((item, index) => {
    headerData.push([
      (index + 1).toString(),
      item.title,
      "8471",
      item.quantity.toString(),
      item.price.toLocaleString(),
      item.total.toLocaleString(),
    ]);
  });

  headerData.push(
    [""],
    ["TAX & PRICING SUMMARY"],
    ["Subtotal (Taxable Value):", `₹${subtotal.toLocaleString()}`],
    ["CGST (9.0%):", `₹${cgst.toLocaleString()}`],
    ["SGST (9.0%):", `₹${sgst.toLocaleString()}`],
    [
      "Delivery Charges:",
      invoiceData.pricing.deliveryCharge === 0
        ? "FREE"
        : `₹${invoiceData.pricing.deliveryCharge.toLocaleString()}`,
    ],
    [""],
    ["GRAND TOTAL (INR):", `₹${invoiceData.pricing.finalTotal.toLocaleString()}`],
    [""],
    ["Customer Support: support@getyourprojectdone.in | WhatsApp: +91 70300 23573"],
    ["Warranty: 7-Day Technical Replacement Support on All Hardware Kits"]
  );

  const ws = XLSX.utils.aoa_to_sheet(headerData);
  ws["!cols"] = [
    { wch: 15 },
    { wch: 45 },
    { wch: 12 },
    { wch: 10 },
    { wch: 15 },
    { wch: 15 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, "Tax Invoice");
  const fileName = `GetYourProjectDone_Invoice_${invoiceData.orderId}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

export const generatePDFInvoice = (invoiceData) => {
  const doc = new jsPDF();

  const subtotal = invoiceData.pricing.subtotal;
  const gst = invoiceData.pricing.gst || Math.round(subtotal * 0.18);
  const cgst = Math.round(gst / 2);
  const sgst = Math.round(gst / 2);

  // Brand Header
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 62, 139); // #003e8b
  doc.text("GET YOUR PROJECT DONE", 14, 18);

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(251, 123, 2); // #fb7b02
  doc.text("ENGIPRO TECHNOLOGIES PVT. LTD.", 14, 25);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text("GSTIN: 27AABCU9603R1ZM  |  PAN: AABCU9603R  |  State: Maharashtra (27)", 14, 31);
  doc.text("Shivaji Nagar, Pune, Maharashtra - 411005  |  support@getyourprojectdone.in", 14, 36);

  // Invoice Title Right Aligned
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 0, 0);
  doc.text("TAX INVOICE", 150, 18);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text(`Invoice No: INV-${invoiceData.orderId}`, 140, 25);
  doc.text(`Order ID: ${invoiceData.orderId}`, 140, 30);
  doc.text(`Date: ${invoiceData.orderDate}`, 140, 35);
  doc.text(`Payment: ${invoiceData.paymentMethod}`, 140, 40);

  doc.setDrawColor(200, 200, 200);
  doc.line(14, 45, 196, 45);

  // Customer Information
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 62, 139);
  doc.text("BILLED TO & SHIPPED TO:", 14, 52);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(`${invoiceData.customerInfo.name}`, 14, 58);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(70, 70, 70);
  doc.text(`Phone: +91 ${invoiceData.customerInfo.mobile}   |   Email: ${invoiceData.customerInfo.email || "N/A"}`, 14, 63);
  doc.text(`Address: ${invoiceData.customerInfo.address}`, 14, 68);
  doc.text(`${invoiceData.customerInfo.city}, ${invoiceData.customerInfo.state} - ${invoiceData.customerInfo.pincode}`, 14, 73);

  // Items Table
  const tableStartY = 78;
  const tableData = invoiceData.items.map((item, index) => [
    (index + 1).toString(),
    item.title,
    "8471",
    item.quantity.toString(),
    `Rs. ${Number(item.price).toLocaleString()}`,
    `Rs. ${Number(item.total).toLocaleString()}`,
  ]);

  doc.autoTable({
    startY: tableStartY,
    head: [["#", "Product Description", "HSN", "Qty", "Unit Price", "Total"]],
    body: tableData,
    theme: "grid",
    headStyles: { 
      fillColor: [0, 62, 139], 
      textColor: [255, 255, 255], 
      fontStyle: "bold",
      fontSize: 8.5 
    },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 85 },
      2: { cellWidth: 20, halign: "center" },
      3: { cellWidth: 15, halign: "center" },
      4: { cellWidth: 28, halign: "right" },
      5: { cellWidth: 28, halign: "right" },
    },
  });

  const finalY = doc.lastAutoTable.finalY + 8;

  // Support notes on left
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 62, 139);
  doc.text("CUSTOMER SUPPORT & WARRANTY:", 14, finalY);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text("• 7-Day Technical Component Replacement Guarantee.", 14, finalY + 5);
  doc.text("• WhatsApp Support: +91 70300 23573", 14, finalY + 10);
  doc.text("• Helpline: +91 96994 56731 | support@getyourprojectdone.in", 14, finalY + 15);
  doc.text("• Live order tracking available at www.getyourprojectdone.in/track-order", 14, finalY + 20);

  // Pricing summary on right
  const summaryX = 135;
  doc.setFontSize(8.5);
  doc.setTextColor(60, 60, 60);

  doc.text(`Taxable Subtotal:`, summaryX, finalY);
  doc.text(`Rs. ${subtotal.toLocaleString()}`, 196, finalY, { align: "right" });

  doc.text(`CGST (9.0%):`, summaryX, finalY + 5);
  doc.text(`Rs. ${cgst.toLocaleString()}`, 196, finalY + 5, { align: "right" });

  doc.text(`SGST (9.0%):`, summaryX, finalY + 10);
  doc.text(`Rs. ${sgst.toLocaleString()}`, 196, finalY + 10, { align: "right" });

  doc.text(`Delivery:`, summaryX, finalY + 15);
  doc.text(
    invoiceData.pricing.deliveryCharge === 0 ? "FREE" : `Rs. ${invoiceData.pricing.deliveryCharge.toLocaleString()}`,
    196,
    finalY + 15,
    { align: "right" }
  );

  doc.setDrawColor(0, 62, 139);
  doc.line(summaryX, finalY + 19, 196, finalY + 19);

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 62, 139);
  doc.text(`FINAL TOTAL:`, summaryX, finalY + 25);
  doc.text(`Rs. ${invoiceData.pricing.finalTotal.toLocaleString()}`, 196, finalY + 25, { align: "right" });

  // Signature line
  const footerY = Math.max(finalY + 45, 260);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(120, 120, 120);
  doc.text("This is a computer-generated tax invoice and requires no physical signature.", 14, footerY);
  doc.text("For Engipro Technologies Pvt. Ltd. (Authorized Signatory)", 196, footerY, { align: "right" });

  const fileName = `Invoice_${invoiceData.orderId}.pdf`;
  doc.save(fileName);
};
