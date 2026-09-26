import React, { useRef } from "react";
import { 
  X, 
  Printer, 
  Download, 
  ShieldCheck, 
  Phone, 
  Mail, 
  MapPin, 
  Building2, 
  FileText, 
  CheckCircle2, 
  HelpCircle,
  ExternalLink
} from "lucide-react";
import { generatePDFInvoice } from "../lib/invoice-genrator";

export default function TaxInvoiceModal({ isOpen, onClose, orderData }) {
  const invoiceRef = useRef(null);

  if (!isOpen || !orderData) return null;

  const orderId = orderData.orderId || orderData.id || "N/A";
  const invoiceNumber = orderData.invoiceNumber || `INV-${orderId}`;
  const orderDate = orderData.createdAt 
    ? new Date(orderData.createdAt).toLocaleDateString("en-IN", { 
        year: "numeric", 
        month: "short", 
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : new Date().toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });

  const items = orderData.items || orderData.OrderItems || [];
  const subtotal = Number(orderData.subtotal) || 
    items.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0) || 
    Math.round(Number(orderData.totalAmount || 0) / 1.18);

  const gst = Number(orderData.gst) || Math.round(subtotal * 0.18);
  const cgst = Math.round(gst / 2);
  const sgst = Math.round(gst / 2);
  const deliveryCharge = Number(orderData.deliveryCharge) || (subtotal > 2000 ? 0 : 99);
  const finalTotal = Number(orderData.totalAmount || orderData.finalTotal) || (subtotal + gst + deliveryCharge);

  const customerName = orderData.customerName || orderData.customer?.name || orderData.profile?.name || "Valued Customer";
  const customerPhone = orderData.mobile || orderData.customer?.mobile || orderData.profile?.phoneNumber || "N/A";
  const customerEmail = orderData.email || orderData.customer?.email || orderData.profile?.email || "customer@getyourprojectdone.in";
  const customerAddress = orderData.address || orderData.shippingAddress || orderData.customer?.address || orderData.profile?.address || "Address on File";
  const customerCity = orderData.city || orderData.customer?.city || orderData.profile?.city || "";
  const customerState = orderData.state || orderData.customer?.state || orderData.profile?.state || "Maharashtra";
  const customerPincode = orderData.pincode || orderData.customer?.pincode || orderData.profile?.pincode || "";

  const paymentMethod = orderData.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment (Verified)";
  const paymentStatus = (orderData.paymentStatus || (orderData.paymentMethod === "cod" ? "Pending on Delivery" : "Paid")).toUpperCase();

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    const pdfData = {
      orderId,
      orderDate,
      paymentMethod,
      customerInfo: {
        name: customerName,
        email: customerEmail,
        mobile: customerPhone,
        address: customerAddress,
        city: customerCity,
        state: customerState,
        pincode: customerPincode,
      },
      items: items.map(item => ({
        title: item.title || item.Project?.title || item.EngineeringKit?.title || `Engineering Kit #${item.id}`,
        quantity: item.quantity || 1,
        price: Number(item.price || 0),
        total: Number(item.price || 0) * Number(item.quantity || 1)
      })),
      pricing: {
        subtotal,
        discount: 0,
        gst,
        deliveryCharge,
        finalTotal
      }
    };
    generatePDFInvoice(pdfData);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-gray-200 overflow-hidden flex flex-col my-auto print:shadow-none print:border-none print:max-w-none print:rounded-none">
        
        {/* Modal Controls Bar (hidden during print) */}
        <div className="bg-gray-900 text-white px-5 py-3 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#fb7b02]" />
            <span className="text-xs font-bold tracking-wider uppercase">Official GST Tax Invoice</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-1.5 bg-[#fb7b02] hover:bg-[#e06d00] text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white p-1 rounded-md transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div ref={invoiceRef} className="p-6 sm:p-8 bg-white text-gray-800 text-xs font-sans print:p-0">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start pb-6 border-b-2 border-gray-200 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#003e8b] flex items-center justify-center text-white font-black text-sm">
                  K
                </div>
                <h1 className="text-xl font-black text-gray-900 tracking-tight">
                  Get Your Project Done
                </h1>
              </div>
              <p className="text-[11px] font-bold text-[#fb7b02] uppercase tracking-wider mt-0.5">
                Engipro Technologies Private Limited
              </p>
              <p className="text-[11px] text-gray-500 mt-1 max-w-xs leading-relaxed">
                Innovation & Robotics Hub, Shivaji Nagar, Pune, Maharashtra - 411005
              </p>
              <div className="mt-2 space-y-0.5 text-[10px] text-gray-600">
                <p><b>GSTIN:</b> <span className="font-mono font-bold text-[#003e8b]">27AABCU9603R1ZM</span> (State Code: 27)</p>
                <p><b>PAN:</b> <span className="font-mono font-bold">AABCU9603R</span> | <b>CIN:</b> U72900PN2023PTC219800</p>
                <p><b>Support:</b> support@getyourprojectdone.in | +91 96994 56731</p>
              </div>
            </div>

            <div className="sm:text-right bg-blue-50/70 p-4 rounded-xl border border-blue-100 sm:min-w-[220px]">
              <span className="inline-block bg-[#003e8b] text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded tracking-widest mb-1.5">
                ORIGINAL FOR RECIPIENT
              </span>
              <h2 className="text-base font-extrabold text-gray-900 uppercase tracking-tight">TAX INVOICE</h2>
              <div className="mt-2 space-y-1 text-[11px]">
                <p><span className="text-gray-500">Invoice No:</span> <b className="font-mono text-[#003e8b]">{invoiceNumber}</b></p>
                <p><span className="text-gray-500">Order ID:</span> <b className="font-mono">{orderId}</b></p>
                <p><span className="text-gray-500">Date:</span> <b>{orderDate}</b></p>
                <p><span className="text-gray-500">Place of Supply:</span> <b>{customerState} (27)</b></p>
              </div>
            </div>
          </div>

          {/* Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-b border-gray-200">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 mb-1">
                Billed To & Shipped To:
              </p>
              <p className="text-sm font-extrabold text-gray-900">{customerName}</p>
              <p className="text-gray-600 mt-1 leading-relaxed">
                {customerAddress}
              </p>
              <p className="text-gray-600 font-medium">
                {customerCity}{customerCity && customerState ? ", " : ""}{customerState} {customerPincode ? `- ${customerPincode}` : ""}
              </p>
              <p className="text-gray-500 mt-1">Phone: <b>+91 {customerPhone}</b></p>
              {customerEmail && <p className="text-gray-500">Email: {customerEmail}</p>}
            </div>

            <div className="sm:text-right flex flex-col sm:items-end justify-center">
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-left w-full sm:w-auto sm:min-w-[200px]">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Payment Information</p>
                <p className="text-xs font-bold text-gray-800">Method: <span>{paymentMethod}</span></p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="text-xs text-gray-500">Status:</span>
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                    paymentStatus.includes("PAID") 
                      ? "bg-green-100 text-green-800" 
                      : "bg-yellow-100 text-yellow-800"
                  }`}>
                    {paymentStatus}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="py-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-800 text-[10px] font-black uppercase text-gray-700 tracking-wider">
                  <th className="py-2 w-8">#</th>
                  <th className="py-2">Description of Goods / Project Kits</th>
                  <th className="py-2 text-center w-20">HSN/SAC</th>
                  <th className="py-2 text-center w-14">Qty</th>
                  <th className="py-2 text-right w-24">Unit Rate</th>
                  <th className="py-2 text-right w-24">Taxable Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {items.length > 0 ? (
                  items.map((item, idx) => {
                    const title = item.title || item.Project?.title || item.EngineeringKit?.title || `Engineering Kit #${item.id}`;
                    const qty = Number(item.quantity) || 1;
                    const price = Number(item.price) || 0;
                    const lineTotal = price * qty;
                    return (
                      <tr key={idx} className="hover:bg-gray-50/50">
                        <td className="py-2.5 text-gray-400 font-mono">{idx + 1}</td>
                        <td className="py-2.5 font-bold text-gray-800">
                          {title}
                          <span className="block text-[10px] font-normal text-gray-400">
                            Pre-tested hardware circuits & programmed microcontroller
                          </span>
                        </td>
                        <td className="py-2.5 text-center font-mono text-gray-500 text-[11px]">8471 / 9023</td>
                        <td className="py-2.5 text-center font-bold text-gray-700">{qty}</td>
                        <td className="py-2.5 text-right font-medium text-gray-600">₹{price.toLocaleString()}</td>
                        <td className="py-2.5 text-right font-extrabold text-gray-900">₹{lineTotal.toLocaleString()}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td className="py-2.5 text-gray-400 font-mono">1</td>
                    <td className="py-2.5 font-bold text-gray-800">
                      Engineering Project / DIY Kit
                    </td>
                    <td className="py-2.5 text-center font-mono text-gray-500">8471</td>
                    <td className="py-2.5 text-center font-bold text-gray-700">1</td>
                    <td className="py-2.5 text-right font-medium text-gray-600">₹{subtotal.toLocaleString()}</td>
                    <td className="py-2.5 text-right font-extrabold text-gray-900">₹{subtotal.toLocaleString()}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pricing Totals & Tax Breakup */}
          <div className="pt-4 border-t-2 border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
              <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 space-y-1.5 text-[11px]">
                <p className="font-extrabold text-gray-800 text-xs flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
                  Tax & Quality Warranty Statement
                </p>
                <p className="text-gray-500 leading-relaxed">
                  This document serves as an authentic Tax Invoice under the Central Goods and Services Tax Act, 2017. All hardware kits include 7-Day Technical Replacement Support.
                </p>
              </div>

              <div className="text-[11px] text-gray-500 space-y-1">
                <p className="font-bold text-gray-700">Dedicated Customer Support:</p>
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#fb7b02]" /> +91 96994 56731 / +91 70300 23573
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#fb7b02]" /> support@getyourprojectdone.in
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-gray-600 py-1">
                <span>Subtotal (Taxable Value):</span>
                <span className="font-bold text-gray-800">₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600 py-1">
                <span>CGST (9.0%):</span>
                <span className="font-bold text-gray-800">₹{cgst.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600 py-1">
                <span>SGST (9.0%):</span>
                <span className="font-bold text-gray-800">₹{sgst.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600 py-1 border-b border-gray-100 pb-2">
                <span>Shipping & Express Handling:</span>
                <span className="font-bold text-gray-800">
                  {deliveryCharge === 0 ? <span className="text-green-600 font-extrabold">FREE</span> : `₹${deliveryCharge.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between text-sm py-2 bg-blue-50/80 px-3 rounded-lg border border-blue-100 font-black text-gray-900">
                <span>Grand Total (INR):</span>
                <span className="text-[#003e8b] font-mono text-base">₹{finalTotal.toLocaleString()}</span>
              </div>
              <p className="text-[10px] text-gray-400 text-right">
                (Inclusive of all applicable Central & State Taxes)
              </p>
            </div>
          </div>

          {/* Footer Signature */}
          <div className="mt-8 pt-6 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center text-[10px] text-gray-400 gap-4">
            <p>Thank you for shopping with KitsIndia & Get Your Project Done!</p>
            <div className="text-right">
              <p className="font-bold text-gray-700">For Engipro Technologies Pvt. Ltd.</p>
              <div className="h-9 flex items-center justify-end">
                <span className="font-serif italic text-gray-500 text-xs px-2 border-b border-gray-300">
                  Authorized Signatory
                </span>
              </div>
              <p className="text-[9px] text-gray-400 mt-0.5">Digitally Generated Tax Invoice</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
