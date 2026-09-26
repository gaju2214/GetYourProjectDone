import React, { createContext, useReducer, useContext, useEffect, useCallback } from "react";
import { useAuth } from "./AuthContext";
import api from "../api";

const CartContext = createContext();

const initialState = {
  items: [],
  subtotal: 0,
  gst: 0,
  deliveryCharge: 0,
  finalTotal: 0,
  itemCount: 0,
  loading: false,
};

const calculateTotals = (items) => {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce(
    (sum, i) => sum + (Number(i.price) || 0) * (Math.max(1, Number(i.quantity) || 1)),
    0
  );
  const gstRate = 0.18; // 18% standard GST
  const gst = Math.round(subtotal * gstRate);
  const deliveryCharge = subtotal > 2000 || subtotal === 0 ? 0 : 99;
  const finalTotal = subtotal + gst + deliveryCharge;
  const itemCount = safeItems.reduce(
    (sum, i) => sum + Math.max(1, Number(i.quantity) || 1),
    0
  );

  return { subtotal, gst, deliveryCharge, finalTotal, itemCount };
};

const cartReducer = (state, action) => {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };

    case "SET_CART": {
      const payload = action.payload;
      let items = [];
      let backendTotals = null;

      if (Array.isArray(payload)) {
        items = payload;
      } else if (payload && Array.isArray(payload.items)) {
        items = payload.items;
        backendTotals = {
          subtotal: Number(payload.subtotal),
          gst: Number(payload.gst),
          deliveryCharge: Number(payload.deliveryCharge),
          finalTotal: Number(payload.finalTotal),
          itemCount: Number(payload.itemCount),
        };
      }

      const computed = calculateTotals(items);
      const totals = backendTotals && !isNaN(backendTotals.finalTotal)
        ? {
            subtotal: backendTotals.subtotal,
            gst: backendTotals.gst,
            deliveryCharge: backendTotals.deliveryCharge,
            finalTotal: backendTotals.finalTotal,
            itemCount: backendTotals.itemCount || computed.itemCount,
          }
        : computed;

      return {
        ...state,
        items,
        ...totals,
        loading: false,
      };
    }

    case "ADD_TO_CART":
    case "ADD_ITEM": {
      const payloadItem = action.payload || {};
      const qtyToAdd = Math.max(1, Number(payloadItem.quantity) || 1);
      const isEngineeringKit =
        payloadItem.itemType === "engineering_kit" || !!payloadItem.engineeringKitId;
      const targetProjId = payloadItem.projectId || (!isEngineeringKit ? payloadItem.id : null);
      const targetKitId = payloadItem.engineeringKitId || (isEngineeringKit ? payloadItem.id : null);

      const existingIndex = state.items.findIndex((item) => {
        if (payloadItem.cartItemId && item.id === payloadItem.cartItemId) return true;
        if (isEngineeringKit) {
          return item.itemType === "engineering_kit" && (item.engineeringKitId === targetKitId || item.id === targetKitId);
        } else {
          return item.itemType !== "engineering_kit" && (item.projectId === targetProjId || item.id === targetProjId);
        }
      });

      let updatedItems;
      if (existingIndex > -1) {
        updatedItems = state.items.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: (Number(item.quantity) || 1) + qtyToAdd }
            : item
        );
      } else {
        const newItem = {
          ...payloadItem,
          id: payloadItem.cartItemId || payloadItem.id || `cart-${Date.now()}`,
          cartItemId: payloadItem.cartItemId || payloadItem.id,
          quantity: qtyToAdd,
          itemType: isEngineeringKit ? "engineering_kit" : "project",
          projectId: targetProjId,
          engineeringKitId: targetKitId,
        };
        updatedItems = [...state.items, newItem];
      }

      const totals = calculateTotals(updatedItems);
      return { ...state, items: updatedItems, ...totals };
    }

    case "REMOVE_ITEM": {
      const removeId = action.payload;
      const updatedItems = state.items.filter(
        (item) => item.id !== removeId && item.cartItemId !== removeId
      );
      const totals = calculateTotals(updatedItems);
      return { ...state, items: updatedItems, ...totals };
    }

    case "UPDATE_QUANTITY": {
      const { id, quantity } = action.payload;
      const newQty = Math.max(1, Number(quantity) || 1);
      const updatedItems = state.items.map((item) =>
        item.id === id || item.cartItemId === id ? { ...item, quantity: newQty } : item
      );
      const totals = calculateTotals(updatedItems);
      return { ...state, items: updatedItems, ...totals };
    }

    case "CLEAR_CART":
      return {
        ...state,
        items: [],
        subtotal: 0,
        gst: 0,
        deliveryCharge: 0,
        finalTotal: 0,
        itemCount: 0,
      };

    default:
      return state;
  }
};

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const { user, isLoggedIn } = useAuth();

  const fetchCartFromBackend = useCallback(async () => {
    const activeUserId = user?.id || user?.userId || user?.user_id;
    const token = localStorage.getItem("token");

    if (isLoggedIn && token) {
      try {
        dispatch({ type: "SET_LOADING", payload: true });
        const res = await api.get(`/api/cart${activeUserId ? `/${activeUserId}` : ""}`);
        if (res.data) {
          dispatch({ type: "SET_CART", payload: res.data });
        }
      } catch (err) {
        console.warn("Could not fetch cart from server:", err);
      } finally {
        dispatch({ type: "SET_LOADING", payload: false });
      }
    } else if (!isLoggedIn && !token) {
      dispatch({ type: "CLEAR_CART" });
    }
  }, [isLoggedIn, user?.id, user?.userId, user?.user_id]);

  useEffect(() => {
    fetchCartFromBackend();
  }, [fetchCartFromBackend]);

  // Unified helper functions exposed to all components
  const addToCart = async (product, quantity = 1, customItemType = null) => {
    const isEngineeringKit =
      customItemType === "engineering_kit" ||
      product.itemType === "engineering_kit" ||
      !!product.engineeringKitId;

    const itemType = isEngineeringKit ? "engineering_kit" : "project";
    const productId = product.projectId || product.id;
    const engineeringKitId = product.engineeringKitId || product.id;
    const targetUserId = user?.id || user?.userId || user?.user_id;

    // Optimistic UI update for immediate trolley response
    dispatch({
      type: "ADD_TO_CART",
      payload: {
        ...product,
        quantity,
        itemType,
        projectId: itemType === "project" ? productId : null,
        engineeringKitId: itemType === "engineering_kit" ? engineeringKitId : null,
      },
    });

    // Persist to backend database if logged in
    const token = localStorage.getItem("token");
    if (isLoggedIn && token) {
      try {
        const payload = {
          userId: targetUserId,
          itemType,
          quantity,
          ...(itemType === "engineering_kit" ? { engineeringKitId } : { projectId }),
        };

        const res = await api.post("/api/cart/add", payload);
        if (res.data && res.data.items) {
          dispatch({ type: "SET_CART", payload: res.data });
        }
      } catch (error) {
        console.error("Failed to sync add-to-cart with backend:", error);
      }
    }
  };

  const updateQuantity = async (cartItemId, newQuantity) => {
    const validQty = Math.max(1, Number(newQuantity) || 1);

    // Optimistic UI update
    dispatch({
      type: "UPDATE_QUANTITY",
      payload: { id: cartItemId, quantity: validQty },
    });

    const token = localStorage.getItem("token");
    if (isLoggedIn && token) {
      try {
        const res = await api.put(`/api/cart/update/${cartItemId}`, {
          quantity: validQty,
        });
        if (res.data && res.data.items) {
          dispatch({ type: "SET_CART", payload: res.data });
        }
      } catch (error) {
        console.error("Failed to sync quantity update with backend:", error);
      }
    }
  };

  const removeFromCart = async (cartItemId) => {
    // Optimistic UI update
    dispatch({
      type: "REMOVE_ITEM",
      payload: cartItemId,
    });

    const token = localStorage.getItem("token");
    if (isLoggedIn && token) {
      try {
        const res = await api.delete(`/api/cart/${cartItemId}`);
        if (res.data && res.data.items) {
          dispatch({ type: "SET_CART", payload: res.data });
        }
      } catch (error) {
        console.error("Failed to sync removal with backend:", error);
      }
    }
  };

  const clearCart = async () => {
    dispatch({ type: "CLEAR_CART" });

    const token = localStorage.getItem("token");
    if (isLoggedIn && token) {
      try {
        await api.delete("/api/cart/clear");
      } catch (error) {
        console.error("Failed to clear cart on backend:", error);
      }
    }
  };

  const refreshCart = async () => {
    await fetchCartFromBackend();
  };

  return (
    <CartContext.Provider
      value={{
        state,
        dispatch,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        refreshCart,
        cartCount: state.itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
