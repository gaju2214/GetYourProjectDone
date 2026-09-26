import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "../components/ui/Botton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/Card";
import { Separator } from "../components/ui/Separator";
import {
  Trash2,
  Plus,
  Minus,
  Package,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export default function CartPage() {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const { state: cartState, updateQuantity, removeFromCart, clearCart, loading } = useCart();

  const items = Array.isArray(cartState.items) ? cartState.items : [];
  const itemCount =
    typeof cartState.itemCount === "number"
      ? cartState.itemCount
      : items.reduce((sum, i) => sum + Math.max(1, Number(i.quantity) || 1), 0);

  const subtotal = Number(cartState.subtotal) || items.reduce((sum, i) => sum + (Number(i.price) || 0) * (Math.max(1, Number(i.quantity) || 1)), 0);
  const gst = Number(cartState.gst) || Math.round(subtotal * 0.18);
  const deliveryCharge = Number(cartState.deliveryCharge) ?? (subtotal > 2000 || subtotal === 0 ? 0 : 99);
  const finalTotal = Number(cartState.finalTotal) || (subtotal + gst + deliveryCharge);

  if (loading && items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#003e8b] mx-auto mb-4"></div>
          <p className="text-gray-600 text-sm font-medium">Loading your cart...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-5 text-[#003e8b]">
            <ShoppingBag className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 mb-2">
            Your Cart is Empty
          </h1>
          <p className="text-gray-500 mb-6 text-xs leading-relaxed">
            Looks like you haven't added any project kits or components yet. Explore our verified engineering kits and DIY projects!
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/engineering-kit"
              className="bg-[#003e8b] hover:bg-[#002e66] text-white text-xs font-bold py-2.5 px-5 rounded-lg shadow-sm transition-colors text-center"
            >
              Engineering Kits
            </Link>
            <Link
              to="/diy-project-kits"
              className="bg-[#fb7b02] hover:bg-[#e06d00] text-white text-xs font-bold py-2.5 px-5 rounded-lg shadow-sm transition-colors text-center"
            >
              DIY Project Kits
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleProceedToCheckout = () => {
    navigate("/checkout", {
      state: {
        fromCart: true,
      },
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Shopping Cart
            </h1>
            <div className="h-1 w-12 bg-[#003e8b] my-2 rounded"></div>
            <p className="text-gray-500 text-xs">
              Review items in your cart ({itemCount} {itemCount === 1 ? "unit" : "units"})
            </p>
          </div>
          <button
            onClick={clearCart}
            className="text-xs text-red-500 hover:text-red-700 font-semibold flex items-center gap-1.5 self-start sm:self-auto py-1 px-2.5 rounded hover:bg-red-50 transition-colors cursor-pointer border border-transparent hover:border-red-100"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Column: Cart Items (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <Card className="shadow-sm border border-gray-200 bg-white rounded-xl overflow-hidden">
              <CardHeader className="bg-[#1c1c1c] text-white py-3.5 px-5">
                <CardTitle className="text-xs sm:text-sm font-bold flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-[#fb7b02]" />
                    Cart Items ({items.length} {items.length === 1 ? "Product" : "Products"})
                  </span>
                  <span className="text-gray-400 font-normal text-[11px]">
                    Total Quantity: {itemCount}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 divide-y divide-gray-100">
                {items.map((item) => {
                  const isKit = item.itemType === "engineering_kit" || !!item.engineeringKitId;
                  const itemKey = item.id || item.cartItemId || item.projectId || item.engineeringKitId;

                  return (
                    <div key={itemKey} className="p-4 sm:p-5 hover:bg-gray-50/50 transition-colors">
                      <div className="flex flex-col sm:flex-row gap-4 items-start">
                        {/* Thumbnail */}
                        <div className="relative shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden border border-gray-100 bg-gray-100/80">
                          <img
                            src={item.image || "/placeholder-image.jpg"}
                            alt={item.title || "Product"}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src =
                                "https://images.unsplash.com/photo-1518770660439-4636190af475?w=500";
                            }}
                          />
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    isKit
                                      ? "bg-cyan-50 text-cyan-700 border border-cyan-200"
                                      : "bg-orange-50 text-orange-700 border border-orange-200"
                                  }`}
                                >
                                  {isKit ? "Engineering Kit" : "DIY Project"}
                                </span>
                                {item.difficulty && (
                                  <span className="text-[10px] text-gray-400">
                                    • {item.difficulty}
                                  </span>
                                )}
                              </div>
                              <h3 className="font-bold text-sm text-gray-800 line-clamp-1 hover:text-[#003e8b] transition-colors">
                                {item.title || "Untitled Kit"}
                              </h3>
                            </div>

                            {/* Remove button */}
                            <button
                              onClick={() => removeFromCart(item.id || item.cartItemId)}
                              className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer border-0 bg-transparent shrink-0"
                              title="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Price & Quantity Controls */}
                          <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                            {/* Quantity Buttons */}
                            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white shadow-2xs">
                              <button
                                onClick={() => updateQuantity(item.id || item.cartItemId, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                                className="h-7 w-7 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-600 border-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-3 text-xs font-bold text-gray-800 min-w-[28px] text-center select-none">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.id || item.cartItemId, item.quantity + 1)}
                                className="h-7 w-7 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-600 border-0 cursor-pointer transition-colors"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            {/* Line Subtotal */}
                            <div className="text-right">
                              <div className="text-sm font-extrabold text-[#003e8b]">
                                ₹{((Number(item.price) || 0) * (Number(item.quantity) || 1)).toLocaleString()}
                              </div>
                              <div className="text-[10px] text-gray-400">
                                ₹{(Number(item.price) || 0).toLocaleString()} each
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Guarantees Box */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-gray-200 text-gray-600 text-[11px]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
                <span>100% Verified Quality Components</span>
              </div>
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#003e8b] shrink-0" />
                <span>Safe & Secure Packaging</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#fb7b02] shrink-0" />
                <span>Full Circuit Documentation Included</span>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary Sidebar (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <Card className="shadow-sm border border-gray-200 bg-white rounded-xl overflow-hidden sticky top-24">
              <CardHeader className="bg-[#1c1c1c] text-white py-3.5 px-5">
                <CardTitle className="text-xs sm:text-sm font-bold flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[#fb7b02]" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-2.5 text-xs text-gray-600">
                  <div className="flex justify-between">
                    <span>Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
                    <span className="font-semibold text-gray-800">
                      ₹{subtotal.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      GST (18% Applicable)
                    </span>
                    <span className="font-semibold text-gray-800">
                      ₹{gst.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span>Delivery Charges</span>
                    <span
                      className={`font-semibold ${
                        deliveryCharge === 0 ? "text-green-600 font-bold" : "text-gray-800"
                      }`}
                    >
                      {deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}
                    </span>
                  </div>

                  {deliveryCharge > 0 && (
                    <p className="text-[10px] text-blue-600 bg-blue-50/60 p-2 rounded border border-blue-100">
                      💡 Add ₹{(2001 - subtotal).toLocaleString()} more for <b>FREE Delivery</b>!
                    </p>
                  )}

                  <Separator className="my-3" />

                  <div className="flex justify-between items-center text-sm font-bold text-gray-900 pt-1">
                    <span>Total Amount</span>
                    <span className="text-[#003e8b] text-lg font-black">
                      ₹{finalTotal.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 text-right">
                    (Includes ₹{gst.toLocaleString()} GST)
                  </p>
                </div>

                <div className="pt-2">
                  <Button
                    onClick={handleProceedToCheckout}
                    className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white font-bold py-3 text-sm rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border-0"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>

                <div className="border-t border-gray-100 pt-3 text-center">
                  <Link
                    to="/"
                    className="text-xs font-semibold text-gray-500 hover:text-[#003e8b] transition-colors"
                  >
                    ← Continue Shopping
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}