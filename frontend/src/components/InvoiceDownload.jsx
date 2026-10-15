import React, { useState } from "react";
import { Button } from "../components/ui/Botton";
import { FileSpreadsheet, FileText, Loader2, X, Download, CheckCircle2 } from "lucide-react";
import {
  generateExcelInvoice,
  generatePDFInvoice,
} from "../lib/invoice-genrator";

export const InvoiceDownload = ({ orderData }) => {
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showExcelModal, setShowExcelModal] = useState(false);

  const handleExcelDownload = async () => {
    try {
      setDownloadingExcel(true);
      await generateExcelInvoice(orderData);
      setShowExcelModal(true);
    } catch (err) {
      console.error("Excel download error:", err);
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handlePDFDownload = async () => {
    try {
      setDownloadingPdf(true);
      await generatePDFInvoice(orderData);
    } catch (err) {
      console.error("PDF download error:", err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const items = Array.isArray(orderData?.items) ? orderData.items : [];
  const pricing = orderData?.pricing || {};
  const customer = orderData?.customerInfo || {};

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={downloadingExcel}
          onClick={handleExcelDownload}
          className="flex items-center gap-1.5 bg-white hover:bg-emerald-50 border-gray-200 hover:border-emerald-300 text-xs text-gray-700 hover:text-emerald-700 transition shadow-2xs cursor-pointer"
          title="Download & View Excel Spreadsheet Invoice"
        >
          {downloadingExcel ? (
            <Loader2 className="h-3.5 w-3.5 text-emerald-600 animate-spin" />
          ) : (
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
          )}
          <span>{downloadingExcel ? "Exporting..." : "Excel"}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={downloadingPdf}
          onClick={handlePDFDownload}
          className="flex items-center gap-1.5 bg-white hover:bg-rose-50 border-gray-200 hover:border-rose-300 text-xs text-gray-700 hover:text-rose-700 transition shadow-2xs cursor-pointer"
          title="Download & View PDF Tax Invoice"
        >
          {downloadingPdf ? (
            <Loader2 className="h-3.5 w-3.5 text-rose-600 animate-spin" />
          ) : (
            <FileText className="h-3.5 w-3.5 text-rose-600" />
          )}
          <span>{downloadingPdf ? "Generating..." : "PDF"}</span>
        </Button>
      </div>

      {/* Excel Sheet Interactive Preview Modal */}
      {showExcelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-emerald-200">
            {/* Modal Header */}
            <div className="bg-emerald-700 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="h-5 w-5" />
                <div>
                  <h3 className="text-sm font-bold">Excel Invoice (.xlsx) - Live Preview</h3>
                  <p className="text-[11px] text-emerald-100">
                    File: KitsIndia_Invoice_{orderData?.orderId || "ORDER"}.xlsx
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowExcelModal(false)}
                className="text-white/80 hover:text-white p-1 rounded-md cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Success Banner */}
            <div className="bg-emerald-50 border-b border-emerald-100 p-3 flex items-center gap-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Excel file downloaded!</strong> You can also inspect the exact spreadsheet columns and rows below:
              </span>
            </div>

            {/* Modal Body / Spreadsheet Table */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs font-sans">
              {/* Metadata block */}
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-lg border border-gray-200">
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400">Invoice Details</p>
                  <p className="font-semibold text-gray-800">Invoice: INV-{orderData?.orderId}</p>
                  <p className="text-gray-600">Date: {orderData?.orderDate}</p>
                  <p className="text-gray-600">Payment: {orderData?.paymentMethod}</p>
                  <p className="text-gray-600">Status: <span className="text-emerald-700 font-bold">PAID / VERIFIED</span></p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400">Customer & Shipping</p>
                  <p className="font-semibold text-gray-800">{customer?.name || "Customer"}</p>
                  <p className="text-gray-600">Phone: +91 {customer?.mobile}</p>
                  <p className="text-gray-600">Address: {customer?.address}, {customer?.city} - {customer?.pincode}</p>
                </div>
              </div>

              {/* Items Grid */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-emerald-800 text-white text-[11px]">
                      <th className="p-2.5 font-bold w-12 text-center border-r border-emerald-700">#</th>
                      <th className="p-2.5 font-bold border-r border-emerald-700">Product / Kit Description</th>
                      <th className="p-2.5 font-bold w-16 text-center border-r border-emerald-700">Qty</th>
                      <th className="p-2.5 font-bold w-24 text-right border-r border-emerald-700">Rate (INR)</th>
                      <th className="p-2.5 font-bold w-28 text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {items.map((item, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? "bg-white" : "bg-emerald-50/30"}>
                        <td className="p-2.5 text-center text-gray-500 border-r border-gray-200">{idx + 1}</td>
                        <td className="p-2.5 font-medium text-gray-800 border-r border-gray-200">{item.title}</td>
                        <td className="p-2.5 text-center text-gray-700 border-r border-gray-200">{item.quantity}</td>
                        <td className="p-2.5 text-right text-gray-700 border-r border-gray-200">Rs. {Number(item.price)?.toLocaleString("en-IN")}</td>
                        <td className="p-2.5 text-right font-semibold text-gray-900">Rs. {Number(item.total)?.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pricing Totals */}
              <div className="bg-gray-50 p-3.5 rounded-lg border border-gray-200 ml-auto max-w-xs space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal:</span>
                  <span className="font-medium text-gray-800">Rs. {Number(pricing.subtotal)?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Special Discount (5%):</span>
                  <span>- Rs. {Number(pricing.discount)?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>GST (18% Included):</span>
                  <span>Rs. {Number(pricing.gst)?.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charges:</span>
                  <span>{pricing.deliveryCharge === 0 ? "FREE" : `Rs. ${pricing.deliveryCharge}`}</span>
                </div>
                <div className="pt-2 border-t border-gray-300 flex justify-between font-bold text-sm text-emerald-900">
                  <span>GRAND TOTAL:</span>
                  <span>Rs. {Number(pricing.finalTotal)?.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
              <Button
                size="sm"
                variant="outline"
                onClick={handleExcelDownload}
                className="text-xs flex items-center gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Re-download .xlsx
              </Button>
              <Button
                size="sm"
                onClick={() => setShowExcelModal(false)}
                className="bg-gray-800 hover:bg-gray-900 text-white text-xs px-4 cursor-pointer"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default InvoiceDownload;
