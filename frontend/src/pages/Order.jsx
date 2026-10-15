import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  X,
  Eye,
  ExternalLink,
  MapPin,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { useState, useEffect } from "react";
import api from "../api";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Botton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/Tabs";
import { InvoiceDownload } from "../components/InvoiceDownload";

export default function OrdersPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

  // Tracking Modal State
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [trackingData, setTrackingData] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");

  // Cancellation Modal State
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState("Ordered by mistake");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const navigate = useNavigate();

  // 1. Check authentication
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await api.get("/api/protected/checkAuth");
        if (res.data?.success === true && res.data?.status === 200) {
          setUser(res.data.user);
        } else {
          setUser(null);
          navigate("/auth/login", { replace: true });
        }
      } catch (error) {
        console.error("Authentication check failed:", error);
        setUser(null);
        navigate("/auth/login", { replace: true });
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, [navigate]);

  // 2. Fetch real user orders
  const fetchUserOrders = async (userId) => {
    if (!userId) return;
    setOrdersLoading(true);
    try {
      const res = await api.get(`/api/orders/user/${userId}`);
      const rawOrders = Array.isArray(res.data) ? res.data : res.data?.orders || [];

      // Normalize orders
      const normalized = rawOrders.map((order) => {
        const items =
          order.OrderItems?.map((oi) => {
            const product = oi.Project || oi.EngineeringKit || {};
            return {
              title: product.title || oi.itemType || "Kit Component",
              image: product.image || "/placeholder.svg",
              quantity: oi.quantity || 1,
              price: oi.price || product.price || 0,
            };
          }) || [];

        return {
          id: order.orderId || order.id,
          dbId: order.id,
          orderId: order.orderId,
          date: order.createdAt,
          status: order.status || "pending",
          paymentStatus: order.paymentStatus || "initiated",
          paymentMethod: order.paymentMethod || "online",
          total: order.totalAmount || 0,
          mobile: order.mobile,
          customerName: order.customerName,
          shippingAddress: order.shippingAddress,
          city: order.city,
          state: order.state,
          pincode: order.pincode,
          shiprocket_order_id: order.shiprocket_order_id,
          shiprocket_awb: order.shiprocket_awb,
          courier_name: order.courier_name,
          tracking_url: order.tracking_url,
          items: items.length > 0 ? items : [
            {
              title: `Kit Order (${order.quantity || 1} items)`,
              image: "/placeholder.svg",
              quantity: order.quantity || 1,
              price: order.totalAmount || 0,
            },
          ],
        };
      });

      setOrders(normalized);
    } catch (err) {
      console.error("Failed to load user orders:", err);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id || user?.userId) {
      fetchUserOrders(user.id || user.userId);
    }
  }, [user]);

  // 3. Status helpers
  const getStatusIcon = (status) => {
    const s = String(status).toLowerCase();
    if (s.includes("delivered")) return <CheckCircle className="h-4 w-4 text-emerald-600" />;
    if (s.includes("shipped") || s.includes("transit")) return <Truck className="h-4 w-4 text-blue-600" />;
    if (s.includes("cancel")) return <X className="h-4 w-4 text-rose-600" />;
    return <Clock className="h-4 w-4 text-amber-600" />;
  };

  const getStatusColor = (status) => {
    const s = String(status).toLowerCase();
    if (s.includes("delivered")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (s.includes("shipped") || s.includes("transit")) return "bg-blue-50 text-blue-700 border-blue-200";
    if (s.includes("cancel")) return "bg-rose-50 text-rose-700 border-rose-200";
    return "bg-amber-50 text-amber-700 border-amber-200";
  };

  // 4. Filter orders
  const filterOrders = (tab) => {
    if (tab === "all") return orders;
    return orders.filter((order) => {
      const s = (order.status || "").toLowerCase();
      if (tab === "processing") return s === "pending" || s === "confirmed" || s === "processing" || s === "shipping_pending";
      if (tab === "shipped") return s === "shipped" || s === "in_transit" || s.includes("ship");
      if (tab === "delivered") return s === "delivered";
      if (tab === "cancelled") return s === "cancelled";
      return true;
    });
  };

  // 5. Open live tracking modal
  const handleOpenTracking = async (order) => {
    setTrackingOrder(order);
    setTrackingModalOpen(true);
    setTrackingLoading(true);
    setTrackingError("");
    setTrackingData(null);

    try {
      const res = await api.get(`/api/orders/${order.orderId}/track`);
      if (res.data?.success) {
        setTrackingData(res.data.tracking);
      } else {
        throw new Error(res.data?.message || "Tracking details currently unavailable");
      }
    } catch (err) {
      console.error("Live tracking error:", err);
      setTrackingError(err.response?.data?.message || err.message || "Failed to load live tracking details.");
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleOpenCancel = (order) => {
    setCancellingOrder(order);
    setCancelReason("Ordered by mistake");
    setCancelError("");
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancellingOrder) return;
    setCancelLoading(true);
    setCancelError("");
    try {
      const targetId = cancellingOrder.dbId || cancellingOrder.id || cancellingOrder.orderId;
      const res = await api.post(`/api/orders/${targetId}/cancel`, {
        reason: cancelReason,
      });

      if (res.data?.success) {
        setCancelModalOpen(false);
        if (user?.id || user?.userId) {
          fetchUserOrders(user.id || user.userId);
        }
        alert("✅ Order cancelled successfully!");
      } else {
        throw new Error(res.data?.message || "Failed to cancel order");
      }
    } catch (err) {
      console.error("Cancel order error:", err);
      setCancelError(err.response?.data?.message || err.message || "Failed to cancel order");
    } finally {
      setCancelLoading(false);
    }
  };

  const getOrderInvoiceData = (order) => ({
    orderId: order.orderId || order.id,
    orderDate: order.date
      ? new Date(order.date).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : new Date().toLocaleDateString("en-IN"),
    status: order.status || "confirmed",
    customerInfo: {
      name: order.customerName || user?.name || "Customer",
      mobile: order.mobile || user?.phoneNumber || "",
      email: user?.email || "customer@getyourprojectdone.in",
      address: order.shippingAddress || user?.address || "",
      city: order.city || user?.city || "",
      state: order.state || user?.state || "Maharashtra",
      pincode: order.pincode || user?.pincode || "",
    },
    items: (order.items || []).map((item) => ({
      title: item.title || "Engineering Project Kit",
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      total: (Number(item.price) || 0) * (Number(item.quantity) || 1),
    })),
    pricing: {
      subtotal: Number(order.total) || 0,
      discount: Math.round((Number(order.total) || 0) * 0.05),
      gst: Math.round((Number(order.total) || 0) * 0.18),
      deliveryCharge: (Number(order.total) || 0) > 2000 ? 0 : 99,
      finalTotal: Number(order.total) || 0,
    },
    paymentMethod:
      order.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment (Razorpay)",
    courier_name: order.courier_name || "Shiprocket Express",
    shiprocket_awb: order.shiprocket_awb || "Pending Assignment",
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#003e8b] mx-auto mb-3"></div>
          <p className="text-gray-500 text-sm">Loading your orders...</p>
        </div>
      </div>
    );
  }

  const currentList = filterOrders(activeTab);

  return (
    <div className="min-h-screen bg-gray-50/60 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        
        {/* Page Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">My Orders</h1>
            <p className="text-gray-500 text-xs sm:text-sm mt-1">
              Track, view details, and download invoices for your purchases
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => user && fetchUserOrders(user.id || user.userId)}
            className="flex items-center gap-1.5 self-start sm:self-auto text-xs bg-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Orders
          </Button>
        </div>

        {/* Status Tabs */}
        <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-white border border-gray-200 p-1 rounded-lg">
            <TabsTrigger value="all" className="text-xs data-[state=active]:bg-[#003e8b] data-[state=active]:text-white rounded">
              All ({orders.length})
            </TabsTrigger>
            <TabsTrigger value="processing" className="text-xs data-[state=active]:bg-[#003e8b] data-[state=active]:text-white rounded">
              Processing
            </TabsTrigger>
            <TabsTrigger value="shipped" className="text-xs data-[state=active]:bg-[#003e8b] data-[state=active]:text-white rounded">
              Shipped
            </TabsTrigger>
            <TabsTrigger value="delivered" className="text-xs data-[state=active]:bg-[#003e8b] data-[state=active]:text-white rounded">
              Delivered
            </TabsTrigger>
            <TabsTrigger value="cancelled" className="text-xs data-[state=active]:bg-[#003e8b] data-[state=active]:text-white rounded">
              Cancelled
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-4">
            {ordersLoading ? (
              <div className="p-12 text-center bg-white rounded-lg border border-gray-100">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#003e8b] mx-auto mb-2"></div>
                <p className="text-gray-400 text-xs">Fetching your order history...</p>
              </div>
            ) : currentList.length === 0 ? (
              <Card className="shadow-none border border-gray-200 bg-white">
                <CardContent className="p-12 text-center">
                  <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-gray-800 mb-1">No Orders Found</h3>
                  <p className="text-gray-500 text-xs mb-6">
                    You don't have any {activeTab === "all" ? "" : activeTab} orders yet.
                  </p>
                  <Button
                    onClick={() => navigate("/categories")}
                    className="bg-[#003e8b] hover:bg-[#002e66] text-white text-xs px-6 py-2.5 rounded-lg"
                  >
                    Start Shopping
                  </Button>
                </CardContent>
              </Card>
            ) : (
              currentList.map((order) => (
                <Card
                  key={order.orderId || order.id}
                  className="bg-white border border-gray-200 shadow-xs hover:border-gray-300 transition-all rounded-lg overflow-hidden"
                >
                  {/* Order Top Strip */}
                  <CardHeader className="bg-gray-50/80 p-4 border-b border-gray-100">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900 text-sm">
                            Order #{order.orderId || order.id}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            • {new Date(order.date).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <p className="text-gray-500 text-[11px]">
                          Payment:{" "}
                          <strong className="text-gray-700 capitalize">
                            {order.paymentMethod === "cod" ? "Cash on Delivery" : "Online (Razorpay)"}
                          </strong>{" "}
                          • Status:{" "}
                          <span
                            className={
                              order.paymentStatus === "paid"
                                ? "text-emerald-600 font-semibold"
                                : "text-amber-600 font-semibold"
                            }
                          >
                            {order.paymentStatus?.toUpperCase()}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge className={`${getStatusColor(order.status)} border text-[11px] px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1.5`}>
                          {getStatusIcon(order.status)}
                          <span className="capitalize">{order.status}</span>
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>

                  {/* Order Items List */}
                  <CardContent className="p-4 sm:p-5">
                    <div className="space-y-3">
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-3.5 pb-3 border-b border-gray-50 last:border-b-0 last:pb-0"
                        >
                          <img
                            src={item.image || "/placeholder.svg"}
                            alt={item.title}
                            className="w-14 h-14 rounded border border-gray-100 object-contain bg-gray-50 p-1 shrink-0"
                            onError={(e) => {
                              e.target.src = "/placeholder.svg";
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-xs sm:text-sm text-gray-800 truncate">
                              {item.title}
                            </h4>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              Quantity: {item.quantity} × ₹{item.price?.toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-sm text-[#003e8b]">
                              ₹{(item.price * item.quantity).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Order Footer & Actions */}
                    <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs text-gray-500">
                          Total Amount:{" "}
                          <span className="text-sm font-extrabold text-gray-900">
                            ₹{order.total?.toLocaleString()}
                          </span>
                        </p>
                        {order.shiprocket_awb && (
                          <p className="text-[11px] text-gray-500">
                            Courier:{" "}
                            <span className="font-semibold text-gray-800">
                              {order.courier_name || "Shiprocket Express"}
                            </span>{" "}
                            (AWB: <strong>{order.shiprocket_awb}</strong>)
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Cancel Order Button (if eligible) */}
                        {['pending', 'confirmed', 'shipping_pending'].includes(order.status?.toLowerCase()) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenCancel(order)}
                            className="border-red-200 text-red-600 hover:bg-red-50 text-xs px-3 py-1.5 rounded-md flex items-center gap-1 cursor-pointer bg-white"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel Order
                          </Button>
                        )}

                        {/* Download Invoice Button */}
                        <InvoiceDownload orderData={getOrderInvoiceData(order)} />

                        {/* Track Order Button */}
                        <Button
                          size="sm"
                          onClick={() => handleOpenTracking(order)}
                          className="bg-[#003e8b] hover:bg-[#002e66] text-white text-xs px-3.5 py-1.5 rounded-md flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Truck className="h-3.5 w-3.5" /> Track Shipment
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>

        {/* Live Shiprocket Tracking Modal */}
        {trackingModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-gray-100">
              {/* Modal Header */}
              <div className="bg-[#003e8b] text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck className="h-5 w-5" />
                  <div>
                    <h3 className="text-sm font-bold">Track Shipment</h3>
                    <p className="text-[11px] text-blue-100">
                      Order #{trackingOrder?.orderId}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setTrackingModalOpen(false)}
                  className="text-white/80 hover:text-white p-1 rounded-md"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 max-h-[70vh] overflow-y-auto">
                {trackingLoading ? (
                  <div className="py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#003e8b] mx-auto mb-2"></div>
                    <p className="text-gray-500 text-xs">Fetching live Shiprocket tracking data...</p>
                  </div>
                ) : trackingError ? (
                  <div className="py-6 text-center space-y-3">
                    <AlertCircle className="h-10 w-10 text-amber-500 mx-auto" />
                    <p className="text-xs text-gray-700 font-medium">{trackingError}</p>
                    <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
                      Shipment tracking is activated once the courier picks up the package from our fulfillment center.
                    </p>
                  </div>
                ) : trackingData ? (
                  <div className="space-y-4">
                    {/* Status Overview Card */}
                    <div className="bg-blue-50/60 p-4 rounded-lg border border-blue-100 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Current Status:</span>
                        <span className="font-bold text-[#003e8b] capitalize">
                          {trackingData.current_status || "In Process"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Courier Partner:</span>
                        <span className="font-semibold text-gray-800">
                          {trackingData.courier_name || trackingOrder?.courier_name || "Shiprocket Express"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">AWB Code:</span>
                        <span className="font-mono font-bold text-gray-800">
                          {trackingData.awb_code || trackingOrder?.shiprocket_awb || "Pending Assignment"}
                        </span>
                      </div>
                      {trackingData.expected_delivery && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Estimated Delivery:</span>
                          <span className="font-bold text-emerald-700">
                            {new Date(trackingData.expected_delivery).toLocaleDateString("en-IN", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Timeline Checkpoints */}
                    <div>
                      <h4 className="text-xs font-bold text-gray-700 mb-3 uppercase tracking-wider">
                        Tracking Activity Timeline
                      </h4>
                      {trackingData.activity && trackingData.activity.length > 0 ? (
                        <div className="relative pl-6 space-y-4 border-l-2 border-blue-100 ml-2">
                          {trackingData.activity.map((act, index) => (
                            <div key={index} className="relative">
                              <div
                                className={`absolute -left-[31px] top-0.5 h-3.5 w-3.5 rounded-full border-2 ${
                                  index === 0
                                    ? "bg-[#003e8b] border-white shadow-xs"
                                    : "bg-gray-200 border-white"
                                }`}
                              ></div>
                              <p className="text-xs font-bold text-gray-800">
                                {act.activity || act.status || "Status Update"}
                              </p>
                              <p className="text-[10px] text-gray-500">
                                {act.location || act["sr-status-label"] || "Fulfillment Center"}{" "}
                                {act.date && `• ${new Date(act.date).toLocaleString("en-IN")}`}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-gray-50 rounded border border-gray-100 text-center text-xs text-gray-500">
                          Package is packed and scheduled for courier pickup. Check back shortly for transit checkpoints.
                        </div>
                      )}
                    </div>

                    {/* Direct Tracking Link */}
                    {trackingData.tracking_url && (
                      <div className="pt-2">
                        <a
                          href={trackingData.tracking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold py-2.5 px-3 rounded flex items-center justify-center gap-1.5 transition"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> View on Shiprocket Portal
                        </a>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Modal Footer */}
              <div className="p-3 bg-gray-50 border-t border-gray-100 text-right">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTrackingModalOpen(false)}
                  className="text-xs"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Order Cancellation Modal */}
        {cancelModalOpen && cancellingOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100">
              <div className="p-4 bg-red-50 border-b border-red-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                    <X className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Cancel Order</h3>
                    <p className="text-[11px] text-gray-500">#{cancellingOrder.orderId || cancellingOrder.id}</p>
                  </div>
                </div>
                <button
                  onClick={() => !cancelLoading && setCancelModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-full cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-gray-600">
                  Are you sure you want to cancel this order? Please select a reason for cancellation:
                </p>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-700 block">Cancellation Reason</label>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full text-xs p-2.5 border border-gray-200 rounded-md bg-white focus:outline-none focus:border-[#003e8b]"
                  >
                    <option value="Ordered by mistake">Ordered by mistake</option>
                    <option value="Found a better price">Found a better price</option>
                    <option value="Incorrect shipping address">Incorrect shipping address</option>
                    <option value="Delivery time is too long">Delivery time is too long</option>
                    <option value="Payment method issue">Payment method issue</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {cancelReason === "Other" && (
                  <input
                    type="text"
                    placeholder="Please specify your reason"
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full text-xs p-2.5 border border-gray-200 rounded-md focus:outline-none focus:border-[#003e8b]"
                  />
                )}

                {cancelError && (
                  <div className="p-2.5 bg-red-50 border border-red-100 rounded text-[11px] text-red-600">
                    {cancelError}
                  </div>
                )}
              </div>

              <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={cancelLoading}
                  onClick={() => setCancelModalOpen(false)}
                  className="text-xs"
                >
                  Keep Order
                </Button>
                <Button
                  size="sm"
                  disabled={cancelLoading}
                  onClick={handleConfirmCancel}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs px-4"
                >
                  {cancelLoading ? "Cancelling..." : "Confirm Cancellation"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}