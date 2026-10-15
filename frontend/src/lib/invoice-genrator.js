import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Reliable cross-browser file download helper that ensures correct filename and extension in Downloads
const downloadBlobFile = (data, fileName, mimeType) => {
  let fileObj;
  try {
    fileObj = new File([data], fileName, { type: mimeType });
  } catch (e) {
    fileObj = new Blob([data], { type: mimeType });
  }

  if (window.navigator && window.navigator.msSaveOrOpenBlob) {
    window.navigator.msSaveOrOpenBlob(fileObj, fileName);
    return;
  }

  const blobUrl = window.URL.createObjectURL(fileObj);
  const link = document.createElement("a");
  link.style.display = "none";
  link.href = blobUrl;
  link.setAttribute("download", fileName);
  link.download = fileName;
  link.rel = "noopener";
  document.body.appendChild(link);

  link.click();

  setTimeout(() => {
    try {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {}
  }, 1000);
};

// Safe wrapper to invoke autoTable across CJS / ESM environments
const runAutoTable = (doc, options) => {
  if (typeof doc.autoTable === "function") {
    doc.autoTable(options);
  } else if (typeof autoTable === "function") {
    autoTable(doc, options);
  } else if (typeof autoTable?.default === "function") {
    autoTable.default(doc, options);
  } else {
    console.error("Could not locate jspdf-autotable function");
  }
};

/**
 * Generates and downloads a clean, beautifully formatted Excel Invoice (.xlsx)
 */
export const generateExcelInvoice = (invoiceData) => {
  try {
    if (!invoiceData) throw new Error("Invoice data is required");

    const orderId = invoiceData.orderId || "ORDER";
    const orderDate = invoiceData.orderDate || new Date().toLocaleDateString("en-IN");
    const customer = invoiceData.customerInfo || {};
    const pricing = invoiceData.pricing || {};
    const items = Array.isArray(invoiceData.items) ? invoiceData.items : [];

    const wb = XLSX.utils.book_new();

    const sheetData = [
      ["KITSINDIA - GET YOUR PROJECT DONE (TAX INVOICE)"],
      ["Engineering Project Kits, DIY Hardware & Embedded Solutions"],
      ["Website: www.getyourprojectdone.in | Support: support@getyourprojectdone.in | Contact: +91 70300 23573"],
      ["GSTIN: 27AABCU9603R1ZM | State Code: 27 (Maharashtra)"],
      [""],
      ["INVOICE & ORDER DETAILS", "", "", "CUSTOMER & SHIPPING DETAILS", ""],
      ["Invoice Number:", `INV-${orderId}`, "", "Customer Name:", customer.name || "Customer"],
      ["Order ID:", orderId, "", "Phone Number:", customer.mobile ? `+91 ${customer.mobile}` : "N/A"],
      ["Invoice Date:", orderDate, "", "Email Address:", customer.email || "N/A"],
      ["Payment Mode:", invoiceData.paymentMethod || "Online (Razorpay)", "", "Shipping Address:", customer.address || "N/A"],
      ["Payment Status:", "PAID / CONFIRMED", "", "City / State / PIN:", `${customer.city || ""}, ${customer.state || ""} - ${customer.pincode || ""}`],
      ["Courier Partner:", invoiceData.courier_name || "Shiprocket Express", "", "AWB Tracking:", invoiceData.shiprocket_awb || "Pending Assignment"],
      [""],
      ["#", "Product / Kit Description", "Quantity", "Unit Price (INR)", "Total Amount (INR)"],
    ];

    // Populate line items
    items.forEach((item, index) => {
      const qty = Number(item.quantity) || 1;
      const unitPrice = Number(item.price) || 0;
      const total = Number(item.total) || unitPrice * qty;
      sheetData.push([
        (index + 1).toString(),
        item.title || "Project Kit",
        qty,
        unitPrice,
        total,
      ]);
    });

    const subtotal = Number(pricing.subtotal) || 0;
    const discount = Number(pricing.discount) || Math.round(subtotal * 0.05);
    const gst = Number(pricing.gst) || Math.round((subtotal - discount) * 0.18);
    const delivery = Number(pricing.deliveryCharge) || 0;
    const finalTotal = Number(pricing.finalTotal) || (subtotal - discount + gst + delivery);

    sheetData.push(
      [""],
      ["", "", "", "Subtotal:", subtotal],
      ["", "", "", "Special Discount (5%):", -discount],
      ["", "", "", "GST (18% Included):", gst],
      ["", "", "", "Delivery Charges:", delivery === 0 ? "FREE" : delivery],
      ["", "", "", "GRAND TOTAL (INR):", finalTotal],
      [""],
      ["TERMS & SUPPORT:"],
      ["1. Hardware components carry 7 days replacement warranty against manufacturing defects."],
      ["2. Project source code and documentation can be downloaded from your student dashboard."],
      ["3. For technical support or wiring queries, contact support@getyourprojectdone.in"],
      ["4. This is a computer-generated invoice and requires no physical signature."]
    );

    const ws = XLSX.utils.aoa_to_sheet(sheetData);

    // Optimized column widths
    ws["!cols"] = [
      { wch: 6 },
      { wch: 48 },
      { wch: 12 },
      { wch: 18 },
      { wch: 20 },
    ];

    XLSX.utils.book_append_sheet(wb, ws, "Tax Invoice");
    const fileName = `KitsIndia_Invoice_${orderId}.xlsx`;

    try {
      XLSX.writeFile(wb, fileName);
    } catch (writeErr) {
      console.warn("XLSX.writeFile fallback to manual blob:", writeErr);
      const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      downloadBlobFile(
        excelBuffer,
        fileName,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
    }

    return true;
  } catch (error) {
    console.error("Excel Generation Error:", error);
    alert(`Could not generate Excel invoice: ${error.message}`);
    return false;
  }
};

/**
 * Generates and downloads a high-fidelity, professional PDF Tax Invoice (.pdf)
 */
export const generatePDFInvoice = (invoiceData) => {
  try {
    if (!invoiceData) throw new Error("Invoice data is required");

    const orderId = invoiceData.orderId || "ORDER";
    const orderDate = invoiceData.orderDate || new Date().toLocaleDateString("en-IN");
    const customer = invoiceData.customerInfo || {};
    const pricing = invoiceData.pricing || {};
    const items = Array.isArray(invoiceData.items) ? invoiceData.items : [];

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const primaryColor = [0, 62, 139]; // #003e8b (Deep Navy Blue)
    const slateDark = [15, 23, 42];    // #0f172a
    const slateMuted = [100, 116, 139]; // #64748b
    const bgLight = [248, 250, 252];   // #f8fafc

    // 1. Top Decorative Brand Bar
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, 210, 6, "F");

    // 2. Header Brand Info
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(...primaryColor);
    doc.text("KITSINDIA", 14, 18);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...slateDark);
    doc.text("|  GET YOUR PROJECT DONE", 54, 18);

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slateMuted);
    doc.text("Premium Engineering Projects, Hardware Kits & Embedded Solutions", 14, 23);
    doc.text("GSTIN: 27AABCU9603R1ZM | State Code: 27 (Maharashtra) | Regd. Office: Jalgaon 425002", 14, 27);
    doc.text("Web: www.getyourprojectdone.in | Support: +91 70300 23573 | Email: support@getyourprojectdone.in", 14, 31);

    // 3. Tax Invoice Header Badge (Right)
    doc.setFillColor(...bgLight);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(135, 11, 61, 23, 2, 2, "FD");

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...primaryColor);
    doc.text("TAX INVOICE", 142, 17);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...slateDark);
    doc.text(`INV NO:`, 142, 23);
    doc.setFont("helvetica", "normal");
    doc.text(`INV-${orderId}`, 158, 23);

    doc.setFont("helvetica", "bold");
    doc.text(`DATE:`, 142, 28);
    doc.setFont("helvetica", "normal");
    doc.text(`${orderDate}`, 158, 28);

    // Horizontal Divider
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(14, 36, 196, 36);

    // 4. Two-Column Metadata Boxes
    // Left Box: Billed / Shipped To
    doc.setFillColor(...bgLight);
    doc.roundedRect(14, 40, 88, 36, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...primaryColor);
    doc.text("BILLED & SHIPPED TO", 18, 46);

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...slateDark);
    doc.text(`${customer.name || "Valued Customer"}`, 18, 51);

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slateMuted);
    doc.text(`Contact: +91 ${customer.mobile || "N/A"}`, 18, 56);
    doc.text(`Email: ${customer.email || "N/A"}`, 18, 60);

    const fullAddr = `${customer.address || ""}, ${customer.city || ""}, ${customer.state || ""} ${customer.pincode ? "- " + customer.pincode : ""}`.trim();
    const splitAddr = doc.splitTextToSize(fullAddr || "Address not provided", 80);
    doc.text(splitAddr, 18, 65);

    // Right Box: Order & Payment Details
    doc.setFillColor(...bgLight);
    doc.roundedRect(108, 40, 88, 36, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...primaryColor);
    doc.text("ORDER & PAYMENT SUMMARY", 112, 46);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...slateDark);
    doc.text("Order ID:", 112, 52);
    doc.setFont("helvetica", "normal");
    doc.text(`${orderId}`, 138, 52);

    doc.setFont("helvetica", "bold");
    doc.text("Payment Mode:", 112, 57);
    doc.setFont("helvetica", "normal");
    doc.text(`${invoiceData.paymentMethod || "Online (Razorpay)"}`, 138, 57);

    doc.setFont("helvetica", "bold");
    doc.text("Payment Status:", 112, 62);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(22, 163, 74); // Green
    doc.text("PAID / VERIFIED", 138, 62);

    doc.setTextColor(...slateDark);
    doc.setFont("helvetica", "bold");
    doc.text("Courier Partner:", 112, 67);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slateMuted);
    doc.text(`${invoiceData.courier_name || "Shiprocket Express"}`, 138, 67);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...slateDark);
    doc.text("AWB Code:", 112, 72);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slateMuted);
    doc.text(`${invoiceData.shiprocket_awb || "Pending Assignment"}`, 138, 72);

    // 5. Products Table using autoTable
    const tableData = items.map((item, index) => {
      const qty = Number(item.quantity) || 1;
      const unitPrice = Number(item.price) || 0;
      const total = Number(item.total) || unitPrice * qty;
      return [
        (index + 1).toString(),
        item.title || "Engineering Project Kit",
        qty.toString(),
        `Rs. ${unitPrice.toLocaleString("en-IN")}`,
        `Rs. ${total.toLocaleString("en-IN")}`,
      ];
    });

    runAutoTable(doc, {
      startY: 81,
      head: [["#", "ITEM DESCRIPTION", "QTY", "RATE (INR)", "AMOUNT (INR)"]],
      body: tableData,
      theme: "grid",
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8,
        halign: "left",
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.8,
        textColor: slateDark,
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 98 },
        2: { cellWidth: 18, halign: "center" },
        3: { cellWidth: 28, halign: "right" },
        4: { cellWidth: 28, halign: "right" },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 14, right: 14 },
    });

    // 6. Summary and Totals Section
    const finalTableY = (doc.lastAutoTable?.finalY || 130) + 6;

    // Left Notes / Terms
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...primaryColor);
    doc.text("TERMS & CONDITIONS:", 14, finalTableY + 4);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...slateMuted);
    doc.text("• Hardware components carry 7-day replacement warranty for manufacturing defects.", 14, finalTableY + 9);
    doc.text("• Complete circuit diagrams, firmware code & documentation provided on portal.", 14, finalTableY + 13);
    doc.text("• Technical assistance & guidance available via WhatsApp at +91 70300 23573.", 14, finalTableY + 17);
    doc.text("• This is an electronically generated tax invoice and requires no physical seal.", 14, finalTableY + 21);

    // Right Pricing Box
    const subtotal = Number(pricing.subtotal) || 0;
    const discount = Number(pricing.discount) || Math.round(subtotal * 0.05);
    const gst = Number(pricing.gst) || Math.round((subtotal - discount) * 0.18);
    const delivery = Number(pricing.deliveryCharge) || 0;
    const finalTotal = Number(pricing.finalTotal) || (subtotal - discount + gst + delivery);

    const priceBoxX = 118;
    let priceY = finalTableY + 2;

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slateMuted);
    doc.text("Subtotal:", priceBoxX, priceY);
    doc.setTextColor(...slateDark);
    doc.text(`Rs. ${subtotal.toLocaleString("en-IN")}`, 196, priceY, { align: "right" });

    priceY += 5;
    doc.setTextColor(...slateMuted);
    doc.text("Special Discount (5%):", priceBoxX, priceY);
    doc.setTextColor(22, 163, 74);
    doc.text(`- Rs. ${discount.toLocaleString("en-IN")}`, 196, priceY, { align: "right" });

    priceY += 5;
    doc.setTextColor(...slateMuted);
    doc.text("GST (18% Included):", priceBoxX, priceY);
    doc.setTextColor(...slateDark);
    doc.text(`Rs. ${gst.toLocaleString("en-IN")}`, 196, priceY, { align: "right" });

    priceY += 5;
    doc.setTextColor(...slateMuted);
    doc.text("Delivery Charges:", priceBoxX, priceY);
    doc.setTextColor(...slateDark);
    doc.text(delivery === 0 ? "FREE" : `Rs. ${delivery.toLocaleString("en-IN")}`, 196, priceY, { align: "right" });

    // Total Highlight Bar
    priceY += 7;
    doc.setFillColor(...primaryColor);
    doc.roundedRect(priceBoxX - 2, priceY - 4.5, 80, 9, 1.5, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text("GRAND TOTAL:", priceBoxX + 2, priceY + 1.5);
    doc.text(`Rs. ${finalTotal.toLocaleString("en-IN")}`, 194, priceY + 1.5, { align: "right" });

    // 7. Footer Stamp / Signature Area
    const footerY = 275;
    doc.setDrawColor(226, 232, 240);
    doc.line(14, footerY, 196, footerY);

    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...slateMuted);
    doc.text("KitsIndia • Master Electronics & Hardware Platform • www.getyourprojectdone.in", 14, footerY + 5);
    doc.text("Authorized Signatory: KitsIndia Fulfillment Center", 196, footerY + 5, { align: "right" });

    // Explicit Blob export and anchor download to preserve exact .pdf filename in Downloads
    const pdfBlob = doc.output("blob");
    const fileName = `KitsIndia_Invoice_${orderId}.pdf`;
    downloadBlobFile(pdfBlob, fileName, "application/pdf");

    // Also open in a new browser tab for immediate viewing and printing
    try {
      const pdfBlobUrl = URL.createObjectURL(pdfBlob);
      window.open(pdfBlobUrl, "_blank");
    } catch (e) {
      // Ignore popup blocker if any
    }

    return true;
  } catch (error) {
    console.error("PDF Generation Error:", error);
    alert(`Could not generate PDF invoice: ${error.message}`);
    return false;
  }
};
