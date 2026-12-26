"use client";

import React, { useState } from "react";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { getRemainingQty, useKitchenStore } from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

export default function CounterOrdersPage() {
  const {
    production,
    counterOrders,
    createCounterOrder,
    advanceCounterOrder,
  } = useKitchenStore();
  const toast = useToast();
  const [cart, setCart] = useState<{ itemId: string; quantity: number }[]>([]);

  const addToCart = (itemId: string, maxRemaining: number) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === itemId);
      if (existing) {
        if (existing.quantity >= maxRemaining) return prev;
        return prev.map((c) =>
          c.itemId === itemId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      if (maxRemaining <= 0) return prev;
      return [...prev, { itemId, quantity: 1 }];
    });
  };

  const updateCartQty = (itemId: string, delta: number, max: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.itemId === itemId
            ? { ...c, quantity: Math.min(max, Math.max(0, c.quantity + delta)) }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  // Skip lines whose dish disappeared after a live refresh.
  const cartDetails = cart.flatMap((line) => {
    const prod = production.find((p) => p.id === line.itemId);
    return prod ? [{ ...line, prod }] : [];
  });

  const cartTotal = cartDetails.reduce(
    (sum, c) => sum + c.prod.price * c.quantity,
    0
  );

  const handleCheckout = async () => {
    // On failure the store shows the backend's reason (e.g. insufficient stock).
    const created = await createCounterOrder(cart);
    if (created) {
      setCart([]);
      toast.success(
        `Counter Order ${created.orderNumber} created & stock deducted!`,
        "Order Created"
      );
    }
  };

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
            <ShoppingCart className="w-3.5 h-3.5" />
            On-Demand Counter POS
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
            Walk-In Counter Orders
          </h2>
          <p className="text-xs sm:text-sm text-[#B8AFA6] mt-1">
            Availability is checked live against remaining prepared stock after
            pre-orders.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Available Stock Selector */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {production.map((item) => {
              const rem = getRemainingQty(item);
              const inCart =
                cart.find((c) => c.itemId === item.id)?.quantity ?? 0;
              const availableLeft = rem - inCart;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={availableLeft <= 0}
                  onClick={() => addToCart(item.id, rem)}
                  style={{ backgroundColor: item.cardBg }}
                  className="text-left rounded-[1.6rem] p-4 text-[#0F0D0B] flex flex-col justify-between min-h-[140px] hover:-translate-y-0.5 transition-transform disabled:opacity-50 cursor-pointer shadow-lg"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/75">
                        {item.mealPeriod}
                      </span>
                      <h3 className="font-display text-xl font-bold mt-1.5 leading-tight">
                        {item.name}
                      </h3>
                    </div>
                    <span className="font-display text-2xl font-bold">
                      ₹{item.price}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#0F0D0B]/15">
                    <span className="text-xs font-bold">
                      {availableLeft} {item.unit} available
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#0F0D0B] text-[#FDE68A] flex items-center justify-center">
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 5 Cols: Active POS Ticket + Recent Counter Queue */}
          <div className="xl:col-span-5 space-y-5">
            <div className="rounded-[2rem] bg-[#1C1814] border border-[#F97316]/25 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                  Current Counter Ticket
                </h3>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs font-semibold text-[#FDA4AF] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
              </div>

              {cartDetails.length === 0 ? (
                <div className="rounded-2xl bg-[#120F0D] p-6 text-center text-xs text-[#B8AFA6]">
                  Tap available meals on the left to build an on-demand counter
                  order.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {cartDetails.map(({ prod, quantity }) => {
                    const rem = getRemainingQty(prod);
                    return (
                      <div
                        key={prod.id}
                        className="rounded-2xl bg-[#120F0D] p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#FAF6F0] truncate">
                            {prod.name}
                          </p>
                          <p className="text-xs text-[#F97316]">
                            ₹{prod.price * quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateCartQty(prod.id, -1, rem)}
                            className="w-7 h-7 rounded-full bg-[#29221B] text-[#FAF6F0] flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-display font-bold text-base w-5 text-center">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(prod.id, 1, rem)}
                            className="w-7 h-7 rounded-full bg-[#29221B] text-[#FDE68A] flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-3 border-t border-[#F97316]/15 flex items-center justify-between">
                    <span className="text-sm text-[#B8AFA6]">Total</span>
                    <span className="font-display text-3xl font-bold text-[#FDE68A]">
                      ₹{cartTotal}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    className="w-full h-12 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] transition-colors cursor-pointer"
                  >
                    Create Counter Order
                  </button>
                </div>
              )}
            </div>

            {/* Active Counter Queue */}
            <div className="rounded-[2rem] bg-[#1C1814] border border-[#F97316]/20 p-5 space-y-3">
              <h3 className="font-display text-xl font-bold text-[#FAF6F0]">
                Active Counter Queue
              </h3>
              <div className="space-y-2.5">
                {counterOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-[#120F0D] p-3.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-[#F97316]">
                        {order.orderNumber} • {order.createdAt}
                      </span>
                      <p className="text-xs font-semibold text-[#FAF6F0] mt-0.5">
                        {order.items
                          .map((i) => `${i.quantity}x ${i.name}`)
                          .join(", ")}
                      </p>
                    </div>
                    {order.status !== "collected" ? (
                      <button
                        type="button"
                        onClick={() => advanceCounterOrder(order.id)}
                        className="shrink-0 px-3 py-1.5 rounded-full bg-[#29221B] hover:bg-[#F97316] text-[#FDE68A] hover:text-[#0F0D0B] text-[11px] font-bold cursor-pointer"
                      >
                        {order.status === "preparing" ? "Ready" : "Collect"}
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-[#F97316]">
                        Served
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </KitchenShell>
  );
}
