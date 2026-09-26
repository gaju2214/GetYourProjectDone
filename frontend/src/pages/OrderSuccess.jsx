import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom';
import { 
  CheckCircle, 
  Package, 
  ArrowRight, 
  Home, 
  ShoppingBag, 
  Truck, 
  FileText, 
  Download, 
  Printer, 
  MessageCircle, 
  Phone, 
  ShieldCheck, 
  ExternalLink 
} from 'lucide-react';
import api from '../api';
import TaxInvoiceModal from '../components/TaxInvoiceModal';
import { generatePDFInvoice } from '../lib/invoice-genrator';

const OrderSuccess = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isMock = searchParams.get('mock') === 'true';
  const orderId = searchParams.get('order_id') || location.state?.orderId;
  const initialTotal = location.state?.total;
  const initialPaymentMethod = location.state?.paymentMethod || "Cash on Delivery";

  const [orderData, setOrderData] = useState(location.state?.order || null);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  useEffect(() => {
    const fetchFullOrder = async () => {
      if (!orderId) return;
      try {
        setLoadingOrder(true);
        const res = await api.get(`/api/orders/detail/${encodeURIComponent(orderId)}`);
        if (res.data?.success && res.data.order) {
          setOrderData({
            ...res.data.order,
            ...res.data.invoice,
            orderId: res.data.order.orderId,
            items: res.data.order.OrderItems,
          });
        }
      } catch (err) {
        console.warn("Could not fetch detailed order for invoice, fallback to state:", err.message);
      } finally {
        setLoadingOrder(false);
      }
    };
    fetchFullOrder();
  }, [orderId]);

  const total = orderData?.totalAmount || orderData?.finalTotal || initialTotal;
  const paymentMethod = orderData?.paymentMethod === 'op' 
    ? "Online Payment (Verified)" 
    : (orderData?.paymentMethod || initialPaymentMethod);

  const handleDownloadPDF = () => {
    if (!orderId) return;
    const items = orderData?.items || orderData?.OrderItems || location.state?.checkoutItems || [];
    const subtotal = orderData?.subtotal || location.state?.subtotal || (total ? Math.round(total / 1.18) : 0);
    const gst = orderData?.gst || location.state?.gst || Math.round(subtotal * 0.18);
    const deliveryCharge = orderData?.deliveryCharge !== undefined ? orderData.deliveryCharge : (location.state?.deliveryCharge || 0);

    const pdfData = {
      orderId,
      orderDate: new Date().toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" }),
      paymentMethod,
      customerInfo: {
        name: orderData?.customerName || location.state?.profile?.name || "Customer",
        email: orderData?.email || location.state?.profile?.email || "customer@getyourprojectdone.in",
        mobile: orderData?.mobile || location.state?.profile?.phoneNumber || "N/A",
        address: orderData?.address || orderData?.shippingAddress || location.state?.profile?.address || "Address on File",
        city: orderData?.city || location.state?.profile?.city || "",
        state: orderData?.state || location.state?.profile?.state || "Maharashtra",
        pincode: orderData?.pincode || location.state?.profile?.pincode || "",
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
        finalTotal: total || (subtotal + gst + deliveryCharge)
      }
    };
    generatePDFInvoice(pdfData);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 p-4 sm:p-6 font-sans">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8 text-center space-y-5">
        
        {/* Mock Banner */}
        {isMock && (
          <div className="p-2.5 bg-yellow-50 border border-yellow-300 rounded-lg text-xs text-yellow-800 font-semibold">
            🧪 Test Simulation Mode
          </div>
        )}

        {/* Success Icon */}
        <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 bg-green-50 rounded-full flex items-center justify-center border-4 border-green-100 shadow-xs">
          <CheckCircle className="w-8 h-8 sm:w-10 sm:h-10 text-green-600" />
        </div>

        {/* Success Title */}
        <div>
          <span className="inline-block bg-green-100 text-green-800 text-[10px] font-black uppercase px-2.5 py-0.5 rounded tracking-widest mb-1.5">
            ORDER CONFIRMED & QUEUED
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
            Thank You for Your Order!
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1 max-w-md mx-auto leading-relaxed">
            Your hardware project kit is being tested and packed by our engineering team for safe dispatch across India.
          </p>
        </div>

        {/* Order Details Card */}
        {orderId && (
          <div className="bg-gray-50/90 rounded-2xl p-4 sm:p-5 border border-gray-200 text-left space-y-2.5 text-xs">
            <div className="flex justify-between items-center pb-2.5 border-b border-gray-200">
              <span className="text-gray-500 font-semibold">Order Reference ID</span>
              <span className="font-mono font-black text-[#003e8b] text-sm sm:text-base">
                {orderId}
              </span>
            </div>

            {total && (
              <div className="flex justify-between items-center pt-1">
                <div>
                  <span className="text-gray-500 font-semibold">Authorized Amount</span>
                  <span className="text-[10px] text-gray-400 block font-normal">Includes 18% GST</span>
                </div>
                <span className="font-black text-gray-900 text-base">
                  ₹{Number(total).toLocaleString()}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center pt-1">
              <span className="text-gray-500 font-semibold">Payment Method</span>
              <span className="font-bold text-gray-800 capitalize">
                {paymentMethod}
              </span>
            </div>

            <div className="flex justify-between items-center pt-1 border-t border-gray-200/60 text-[11px]">
              <span className="text-gray-400">Official GSTIN:</span>
              <span className="font-mono font-bold text-gray-600">27AABCU9603R1ZM</span>
            </div>
          </div>
        )}

        {/* High-Value Action Buttons: Track & Invoice */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Link
            to={`/track-order?order_id=${encodeURIComponent(orderId || "")}`}
            className="flex items-center justify-center gap-2 bg-[#003e8b] hover:bg-[#002e66] text-white py-3 px-4 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            <Truck className="w-4 h-4 text-[#fb7b02]" /> Track Shipment Live
          </Link>

          <button
            type="button"
            onClick={() => setIsInvoiceOpen(true)}
            className="flex items-center justify-center gap-2 bg-[#fb7b02] hover:bg-[#e06d00] text-white py-3 px-4 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4" /> View & Print GST Invoice
          </button>
        </div>

        {/* Secondary Action: Download PDF */}
        <button
          type="button"
          onClick={handleDownloadPDF}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold text-xs transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#003e8b]" /> Direct PDF Invoice Download
        </button>

        {/* Shipping Notice */}
        <div className="bg-blue-50/60 rounded-xl p-4 text-left border border-blue-100 text-xs text-gray-700 space-y-2">
          <p className="font-extrabold text-gray-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-green-600" /> Guaranteed Quality & Dispatch
          </p>
          <ul className="space-y-1 text-[11px] text-gray-600 pl-1 leading-relaxed">
            <li>• SMS & WhatsApp notifications will be sent to your registered phone with AWB details.</li>
            <li>• All microcontrollers and circuits undergo 100% pre-dispatch bench testing.</li>
            <li>• Standard express delivery across India in 3-5 business days.</li>
          </ul>
        </div>

        {/* Bottom Navigation */}
        <div className="flex items-center justify-center gap-4 text-xs font-bold text-gray-600 pt-2 border-t border-gray-100">
          <Link to="/orders" className="hover:text-[#003e8b] flex items-center gap-1">
            <Package className="w-3.5 h-3.5" /> All My Orders
          </Link>
          <span>•</span>
          <Link to="/" className="hover:text-[#003e8b] flex items-center gap-1">
            <Home className="w-3.5 h-3.5" /> Continue Shopping
          </Link>
        </div>

        {/* Customer Support Footer */}
        <div className="pt-3 text-[11px] text-gray-500 flex flex-col sm:flex-row items-center justify-center gap-3">
          <span>Need help with this order?</span>
          <div className="flex items-center gap-3">
            <a
              href="https://wa.me/917030023573"
              target="_blank"
              rel="noreferrer"
              className="text-green-600 hover:text-green-700 font-bold flex items-center gap-1"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Support
            </a>
            <span>|</span>
            <a
              href="tel:+919699456731"
              className="text-[#003e8b] hover:underline font-bold flex items-center gap-1"
            >
              <Phone className="w-3.5 h-3.5" /> 9699456731
            </a>
          </div>
        </div>

      </div>

      {/* Tax Invoice Modal */}
      {isInvoiceOpen && (
        <TaxInvoiceModal
          isOpen={isInvoiceOpen}
          onClose={() => setIsInvoiceOpen(false)}
          orderData={orderData || {
            orderId,
            totalAmount: total,
            paymentMethod,
            subtotal: location.state?.subtotal,
            gst: location.state?.gst,
            deliveryCharge: location.state?.deliveryCharge,
            items: location.state?.checkoutItems || [],
            customerName: location.state?.profile?.name || "Customer",
            mobile: location.state?.profile?.phoneNumber || "",
            address: location.state?.profile?.address || "",
            city: location.state?.profile?.city || "",
            state: location.state?.profile?.state || "Maharashtra",
            pincode: location.state?.profile?.pincode || "",
          }}
        />
      )}
    </div>
  );
};

export default OrderSuccess;
