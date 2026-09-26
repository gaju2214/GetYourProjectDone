import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Package, 
  Truck, 
  CheckCircle, 
  Clock, 
  X, 
  Eye, 
  FileText, 
  ArrowRight,
  ShieldCheck,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
  Phone
} from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import TaxInvoiceModal from "../components/TaxInvoiceModal";

export default function OrdersPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState(null);
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const userId = user?.id || user?.userId;
        let fetchedOrders = [];

        if (userId) {
          const res = await api.get(`/api/orders/user/${userId}`);
          if (Array.isArray(res.data)) {
            fetchedOrders = res.data;
          } else if (res.data?.orders && Array.isArray(res.data.orders)) {
            fetchedOrders = res.data.orders;
          }
        }

        // If no user orders found or guest, try fetching orders list
        if (fetchedOrders.length === 0) {
          try {
            const allRes = await api.get(`/api/orders`);
            if (Array.isArray(allRes.data)) {
              fetchedOrders = allRes.data.filter(
                (o) => o.user_id === userId || (user?.phoneNumber && o.mobile === user.phoneNumber)
              );
            }
          } catch (e) {
            // ignore
          }
        }

        setOrders(fetchedOrders);
      } catch (err) {
        console.error("Failed to fetch user orders:", err);
      } finally {
        setLoading(false);
      }
    };

    if (isLoggedIn || user) {
      fetchOrders();
    } else {
      setLoading(false);
    }
  }, [user, isLoggedIn]);

  const getStatusBadge = (status) => {
    const s = (status || "pending").toLowerCase();
    if (s === "delivered") {
      return (
        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded">
          <CheckCircle className="w-3 h-3" /> Delivered
        </span>
      );
    }
    if (s === "shipped") {
      return (
        <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded">
          <Truck className="w-3 h-3" /> Dispatched / In Transit
        </span>
      );
    }
    if (s === "cancelled") {
      return (
        <span className="inline-flex items-center gap-1 bg-red-100 text-red-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded">
          <X className="w-3 h-3" /> Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded">
        <Clock className="w-3 h-3" /> Processing & Testing
      </span>
    );
  };

  const filteredOrders = orders.filter((order) => {
    if (activeTab === "all") return true;
    const s = (order.status || "pending").toLowerCase();
    if (activeTab === "processing") return s === "pending" || s === "confirmed" || s === "processing";
    if (activeTab === "shipped") return s === "shipped";
    if (activeTab === "delivered") return s === "delivered";
    if (activeTab === "cancelled") return s === "cancelled";
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-200 gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#fb7b02]">
              ORDER MANAGEMENT & TRACKING
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
              My Orders & Invoices
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Review purchased hardware project kits, download GST tax receipts, and track shipments live.
            </p>
          </div>

          <Link
            to="/track-order"
            className="inline-flex items-center gap-2 bg-[#003e8b] hover:bg-[#002e66] text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer shrink-0"
          >
            <Truck className="w-4 h-4 text-[#fb7b02]" /> Track Any Order
          </Link>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
          {[
            { id: "all", label: "All Orders" },
            { id: "processing", label: "In Process / Testing" },
            { id: "shipped", label: "Shipped & In Transit" },
            { id: "delivered", label: "Delivered" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-[#003e8b] text-white shadow-xs"
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#003e8b] mx-auto mb-3"></div>
            <p className="text-xs text-gray-500 font-semibold">Loading your orders...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredOrders.length === 0 && (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200 shadow-sm max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-blue-50 text-[#003e8b] mx-auto flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-base font-extrabold text-gray-900 mb-1">No Orders Found</h3>
            <p className="text-xs text-gray-500 mb-6">
              You haven't placed any engineering project orders in this category yet.
            </p>
            <Link
              to="/engineering-kit"
              className="bg-[#003e8b] hover:bg-[#002e66] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2"
            >
              Browse Engineering Kits <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Orders List */}
        {!loading && filteredOrders.length > 0 && (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const orderId = order.orderId || `ORDER-${order.id}`;
              const orderDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });
              const items = order.OrderItems || [];
              const totalAmount = Number(order.totalAmount || 0);

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden transition-all hover:border-gray-300"
                >
                  {/* Card Header */}
                  <div className="bg-gray-50/80 p-4 sm:px-6 border-b border-gray-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <div>
                        <span className="text-gray-400 text-[10px] uppercase font-bold block">
                          Order Placed
                        </span>
                        <span className="font-extrabold text-gray-800">{orderDate}</span>
                      </div>
                      <div className="hidden sm:block text-gray-300">|</div>
                      <div>
                        <span className="text-gray-400 text-[10px] uppercase font-bold block">
                          Total Amount
                        </span>
                        <span className="font-black text-gray-900">
                          ₹{totalAmount.toLocaleString()}
                        </span>
                      </div>
                      <div className="hidden sm:block text-gray-300">|</div>
                      <div>
                        <span className="text-gray-400 text-[10px] uppercase font-bold block">
                          Ship To
                        </span>
                        <span className="font-bold text-gray-800 truncate max-w-[140px] block">
                          {order.customerName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-gray-500 font-mono text-[11px] font-bold">
                        #{orderId}
                      </span>
                      {getStatusBadge(order.status)}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 sm:p-6 space-y-4">
                    {/* Items */}
                    <div className="divide-y divide-gray-100">
                      {items.length > 0 ? (
                        items.map((item) => {
                          const title =
                            item.Project?.title ||
                            item.EngineeringKit?.title ||
                            `Engineering Project Kit #${item.id}`;
                          const image =
                            item.Project?.image ||
                            item.EngineeringKit?.image ||
                            "/placeholder-image.jpg";
                          return (
                            <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
                              <div className="w-14 h-14 rounded-xl bg-gray-100 overflow-hidden border border-gray-200 shrink-0">
                                <img
                                  src={image}
                                  alt={title}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src =
                                      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=500";
                                  }}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                                  {title}
                                </h4>
                                <p className="text-[11px] text-gray-500 mt-0.5">
                                  Quantity: <b>{item.quantity}</b> • Price: ₹
                                  {Number(item.price).toLocaleString()}
                                </p>
                              </div>
                              <span className="text-xs font-black text-gray-900">
                                ₹{(Number(item.price) * Number(item.quantity)).toLocaleString()}
                              </span>
                            </div>
                          );
                        })
                      ) : (
                        <div className="py-2 text-xs text-gray-600">
                          <p className="font-bold">Hardware Project Kit Order</p>
                          <p className="text-[11px] text-gray-400">
                            Quantity: {order.quantity || 1}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions Bar */}
                    <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="text-gray-500 text-[11px]">
                        Payment:{" "}
                        <b className="capitalize text-gray-700">
                          {order.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment"}
                        </b>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/track-order?order_id=${encodeURIComponent(orderId)}`}
                          className="flex items-center gap-1.5 bg-[#003e8b] hover:bg-[#002e66] text-white px-3.5 py-2 rounded-xl font-bold text-xs transition-colors shadow-2xs"
                        >
                          <Truck className="w-3.5 h-3.5 text-[#fb7b02]" /> Track Order
                        </Link>

                        <button
                          type="button"
                          onClick={() => setSelectedOrderForInvoice(order)}
                          className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 px-3.5 py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#003e8b]" /> Tax Receipt
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Tax Invoice Modal */}
      {selectedOrderForInvoice && (
        <TaxInvoiceModal
          isOpen={Boolean(selectedOrderForInvoice)}
          onClose={() => setSelectedOrderForInvoice(null)}
          orderData={{
            ...selectedOrderForInvoice,
            orderId: selectedOrderForInvoice.orderId,
            items: selectedOrderForInvoice.OrderItems,
          }}
        />
      )}
    </div>
  );
}