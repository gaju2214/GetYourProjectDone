import React, { useState, useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { 
  Search, 
  Truck, 
  Package, 
  MapPin, 
  Calendar, 
  Phone, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  Cpu, 
  Home, 
  PackageCheck, 
  Copy, 
  Check, 
  FileText, 
  ArrowLeft,
  MessageCircle,
  AlertCircle
} from "lucide-react";
import api from "../api";
import TaxInvoiceModal from "../components/TaxInvoiceModal";

export default function TrackOrder() {
  const { orderId: paramOrderId } = useParams();
  const [searchParams] = useSearchParams();
  const queryOrderId = searchParams.get("order_id");

  const [inputOrderId, setInputOrderId] = useState(paramOrderId || queryOrderId || "");
  const [loading, setLoading] = useState(false);
  const [trackingData, setTrackingData] = useState(null);
  const [error, setError] = useState("");
  const [copiedAwb, setCopiedAwb] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const fetchTracking = async (idToSearch) => {
    if (!idToSearch || !idToSearch.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/api/orders/track/${encodeURIComponent(idToSearch.trim())}`);
      if (res.data?.success) {
        setTrackingData(res.data);
      } else {
        setError(res.data?.message || "Order not found. Please check the Order ID.");
        setTrackingData(null);
      }
    } catch (err) {
      console.error("Error tracking order:", err);
      setError(
        err.response?.data?.message || 
        "Unable to find shipment with this Order ID. Please verify the ID or contact support."
      );
      setTrackingData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = paramOrderId || queryOrderId;
    if (id) {
      setInputOrderId(id);
      fetchTracking(id);
    }
  }, [paramOrderId, queryOrderId]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (inputOrderId.trim()) {
      fetchTracking(inputOrderId.trim());
    }
  };

  const copyAwb = () => {
    if (trackingData?.awbNumber) {
      navigator.clipboard.writeText(trackingData.awbNumber);
      setCopiedAwb(true);
      setTimeout(() => setCopiedAwb(false), 2500);
    }
  };

  const getStepIcon = (iconName, isCompleted, isCurrent) => {
    const className = `w-5 h-5 ${
      isCompleted ? "text-white" : isCurrent ? "text-white animate-pulse" : "text-gray-400"
    }`;
    switch (iconName) {
      case "Cpu":
        return <Cpu className={className} />;
      case "Truck":
        return <Truck className={className} />;
      case "PackageCheck":
        return <PackageCheck className={className} />;
      case "Home":
        return <Home className={className} />;
      default:
        return <CheckCircle2 className={className} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#003e8b] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to My Orders
          </Link>
          <span className="text-xs text-gray-500 font-medium">
            Pan-India Courier Network
          </span>
        </div>

        {/* Hero Header & Search Bar */}
        <div className="bg-gradient-to-r from-[#003e8b] to-[#002b66] rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-8 translate-y-8">
            <Truck className="w-64 h-64 text-white" />
          </div>

          <div className="relative z-10 max-w-xl">
            <span className="inline-block bg-[#fb7b02] text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded tracking-widest mb-2">
              LIVE SHIPMENT TRACKING
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight mb-2">
              Track Your Engineering Project Kit
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed mb-6">
              Enter your Order ID (e.g., <code className="bg-white/20 px-1.5 py-0.5 rounded font-mono text-white">ORDER...</code>) or AWB Tracking number to inspect real-time courier dispatch progress.
            </p>

            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Enter Order ID (e.g. ORDER2026...)"
                  value={inputOrderId}
                  onChange={(e) => setInputOrderId(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-gray-900 text-xs sm:text-sm font-semibold placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fb7b02] shadow-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="bg-[#fb7b02] hover:bg-[#e06d00] text-white px-5 sm:px-7 py-3 rounded-xl text-xs sm:text-sm font-extrabold shadow-md transition-all cursor-pointer disabled:opacity-50 shrink-0"
              >
                {loading ? "Tracking..." : "Track Now"}
              </button>
            </form>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3 text-xs font-semibold">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
            <p>{error}</p>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#003e8b] mx-auto mb-3"></div>
            <p className="text-xs text-gray-500 font-semibold">Contacting courier logistics server...</p>
          </div>
        )}

        {/* Tracking Details View */}
        {trackingData && !loading && (
          <div className="space-y-6 animate-in fade-in duration-300">
            
            {/* Top Status Card */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-gray-100 gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-500 font-semibold">Order ID:</span>
                    <span className="font-mono font-black text-sm text-[#003e8b]">
                      {trackingData.orderId}
                    </span>
                    <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-0.5 rounded capitalize">
                      {trackingData.status || "Confirmed"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Recipient: <b>{trackingData.recipientName}</b> (+91 {trackingData.recipientPhone})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <button
                    onClick={() => setIsInvoiceOpen(true)}
                    className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#003e8b]" /> View GST Invoice
                  </button>
                  <a
                    href="https://wa.me/917030023573"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-green-600" /> Support
                  </a>
                </div>
              </div>

              {/* Courier & Delivery Meta Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5">
                <div className="bg-blue-50/50 p-3.5 rounded-xl border border-blue-100">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                    Courier Partner
                  </span>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#003e8b] shrink-0" />
                    <p className="text-xs font-bold text-gray-900 truncate">
                      {trackingData.courierPartner}
                    </p>
                  </div>
                </div>

                <div className="bg-blue-50/50 p-3.5 rounded-xl border border-blue-100">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                    AWB Tracking Number
                  </span>
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-xs font-black text-gray-900">
                      {trackingData.awbNumber}
                    </p>
                    <button
                      onClick={copyAwb}
                      className="text-[#003e8b] hover:text-[#002b66] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedAwb ? (
                        <span className="text-green-600 text-[10px] font-bold">Copied!</span>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-blue-50/50 p-3.5 rounded-xl border border-blue-100">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                    Estimated Delivery
                  </span>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#fb7b02] shrink-0" />
                    <p className="text-xs font-black text-gray-900">
                      {trackingData.estimatedDelivery}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stepper Timeline */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <h2 className="text-sm font-black text-gray-900 uppercase tracking-wider mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#fb7b02]" /> Shipment Milestones & Tracking History
              </h2>

              <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200">
                {trackingData.milestones?.map((m) => {
                  const isCompleted = m.completed;
                  const isCurrent = m.current;
                  return (
                    <div key={m.step} className="relative flex items-start gap-4">
                      {/* Node Bullet */}
                      <div
                        className={`absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                          isCompleted
                            ? "bg-green-600 border-green-600 shadow-sm"
                            : isCurrent
                            ? "bg-[#003e8b] border-[#003e8b] shadow-md ring-4 ring-blue-100"
                            : "bg-white border-gray-300"
                        }`}
                      >
                        {getStepIcon(m.icon || "", isCompleted, isCurrent)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 bg-gray-50/70 p-4 rounded-xl border border-gray-200/80">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                          <h3
                            className={`text-xs sm:text-sm font-extrabold ${
                              isCompleted || isCurrent ? "text-gray-900" : "text-gray-400"
                            }`}
                          >
                            {m.title}
                          </h3>
                          <span className="text-[11px] font-mono font-semibold text-gray-500">
                            {m.time}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed">
                          {m.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Shipped Items & Address Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Delivery Address */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2.5">
                  <MapPin className="w-4 h-4 text-[#003e8b]" /> Destination Address
                </h3>
                <div className="text-xs text-gray-600 space-y-1">
                  <p className="font-extrabold text-gray-900 text-sm">{trackingData.recipientName}</p>
                  <p>{trackingData.destination}</p>
                  <p className="text-gray-500 pt-1">
                    Contact: <b>+91 {trackingData.recipientPhone}</b>
                  </p>
                </div>
              </div>

              {/* Shipped Items */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2.5">
                  <Package className="w-4 h-4 text-[#fb7b02]" /> Items In This Shipment
                </h3>
                <div className="divide-y divide-gray-100 text-xs">
                  {trackingData.items?.map((item) => (
                    <div key={item.id} className="py-2 flex items-center justify-between">
                      <div className="pr-2">
                        <p className="font-bold text-gray-900">{item.title}</p>
                        <p className="text-[10px] text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      <span className="font-extrabold text-gray-900 shrink-0">
                        ₹{(Number(item.price) * Number(item.quantity)).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between font-extrabold text-gray-900">
                    <span>Total Amount:</span>
                    <span className="text-[#003e8b]">₹{Number(trackingData.totalAmount).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Support Callout */}
            <div className="bg-gradient-to-r from-blue-50 to-orange-50/50 rounded-2xl p-5 border border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#003e8b] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-gray-900">
                    Have questions about this delivery?
                  </h4>
                  <p className="text-[11px] text-gray-600">
                    Our technical support desk is ready to help with kit assembly, code, or transit.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="tel:+919699456731"
                  className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-800 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#003e8b]" /> Call 9699456731
                </a>
                <a
                  href="https://wa.me/917030023573"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#fb7b02] hover:bg-[#e06d00] text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Support
                </a>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Tax Invoice Modal */}
      {isInvoiceOpen && trackingData && (
        <TaxInvoiceModal
          isOpen={isInvoiceOpen}
          onClose={() => setIsInvoiceOpen(false)}
          orderData={{
            ...trackingData,
            customerName: trackingData.recipientName,
            mobile: trackingData.recipientPhone,
            address: trackingData.destination,
            items: trackingData.items,
          }}
        />
      )}
    </div>
  );
}
