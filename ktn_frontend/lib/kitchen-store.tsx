"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { API_BASE_URL, apiFetch, ApiError } from "@/lib/api/client";
import { useKitchenAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/toast-provider";

export type StaffRole = "kitchen" | "admin";
export type MealPeriod = "breakfast" | "lunch" | "snacks" | "dinner";
export type PortionSize = "Half" | "Regular" | "Large";
export type TokenStatus =
  | "ordered"
  | "preparing"
  | "ready"
  | "collected"
  | "no-show";
export type CounterStatus = "preparing" | "ready" | "collected";
export type WasteReason =
  | "overproduction"
  | "spoilage"
  | "damaged"
  | "customer_leftovers"
  | "other";

export interface ProductionItem {
  id: string;
  menuId: string;
  mealPeriod: MealPeriod;
  name: string;
  unit: string;
  price: number;
  preorderHalf: number;
  preorderRegular: number;
  preorderLarge: number;
  plannedQty: number;
  actualPreparedQty: number;
  servedPreorder: number;
  servedCounter: number;
  wastedQty: number;
  redistributedQty: number;
  cardBg: string;
}

export interface KitchenTokenOrder {
  id: string;
  tokenCode: string;
  customerName: string;
  customerRole: "student" | "faculty";
  institutionalId: string;
  itemName: string;
  portion: PortionSize;
  quantity: number;
  totalPrice: number;
  paymentMode: "pay_at_counter" | "online";
  paymentStatus: "pending" | "paid";
  pickupSlot: string;
  counter: string;
  rackSlot: string;
  status: TokenStatus;
  issuedAt: string;
}

export interface QrVerifyResult {
  booking_id: string;
  token_code: string;
  student_name: string;
  institutional_id: string;
  role: "student" | "faculty";
  item_name: string;
  portion: PortionSize;
  quantity: number;
  total_price: number;
  payment_mode: "pay_at_counter" | "online";
  payment_status: "pending" | "paid";
  pickup_slot_label: string;
  choice_notes: string;
  counter: string;
  rack_slot: string;
  redeemed_at: string | null;
}

export interface AnalyticsDemand {
  preorder_units: number;
  counter_units: number;
  total_demand_units: number;
  preorder_share_pct: number;
  counter_share_pct: number;
  total_bookings: number;
  no_show_count: number;
  no_show_rate_pct: number;
}

export interface AnalyticsOperations {
  preordered_units: number;
  collected_units: number;
  collection_rate_pct: number;
  prepared_units: number;
  served_units: number;
  prepared_vs_served_pct: number;
  wasted_units: number;
  redistributed_units: number;
  served_vs_wasted_pct: number;
}

export interface AnalyticsWaste {
  total_wasted: number;
  by_reason: { reason: string; quantity: number }[];
  by_meal: { meal_period: string; quantity: number }[];
  by_item: { item_name: string; quantity: number; unit: string }[];
  trend: { day: string; prepared: number; wasted: number }[];
}

export interface CounterOrder {
  id: string;
  orderNumber: string;
  items: { itemId: string; name: string; quantity: number; price: number }[];
  totalAmount: number;
  status: CounterStatus;
  createdAt: string;
  createdBy: string;
}

export interface WasteRecord {
  id: string;
  itemId: string;
  itemName: string;
  mealPeriod: MealPeriod;
  quantity: number;
  unit: string;
  reason: WasteReason;
  recordedBy: string;
  recordedAt: string;
}

export interface RedistributionRecord {
  id: string;
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  destination: string;
  recordedBy: string;
  recordedAt: string;
}

export interface MenuSlotConfig {
  id: string;
  label: string;
  counter: string;
  capacity: number;
  booked: number;
}

export interface ManagedMenuItem {
  id: string;
  menuId: string;
  name: string;
  watermark: string;
  subtitle: string;
  description: string;
  category: string;
  artwork: string;
  imageUrl: string;
  cardBg: string;
  portions: PortionSize[];
  unit: string;
  price: number;
  counterPrice: number;
  calories: number;
  dietaryTag: string;
  prepTag: string;
  preorderQuota: number;
  remainingPreorderQuota: number;
  orderableInAdvance: boolean;
  isAvailable: boolean;
  surplusDiscountPct: number;
  wasteSavedPct: number;
}

export interface ManagedMenu {
  id: string;
  date: string;
  mealType: MealPeriod;
  title: string;
  imageUrl: string;
  openTime: string;
  closeTime: string;
  openClock: string;
  closeClock: string;
  status: "open" | "closing_soon" | "closed";
  itemsCount: number;
  items: ManagedMenuItem[];
  slots: MenuSlotConfig[];
}

export interface KitchenFeedbackItem {
  id: string;
  itemName: string;
  userName: string;
  userRole: "student" | "faculty";
  rating: number;
  portionFit: "Just Right" | "Too Large" | "Too Small";
  comment: string;
  createdAt: string;
}

export interface WasteTrendPoint {
  day: string;
  prepared: number;
  wasted: number;
}

// ---------- API response shapes ----------
interface ApiProductionItem {
  id: string;
  menu_id: string;
  meal_period: MealPeriod;
  name: string;
  unit: string;
  price: number;
  card_bg: string;
  preorder_half: number;
  preorder_regular: number;
  preorder_large: number;
  planned_qty: number;
  actual_prepared_qty: number;
  served_preorder: number;
  served_counter: number;
  wasted_qty: number;
  redistributed_qty: number;
}

interface ApiToken {
  id: string;
  token_code: string;
  customer_name: string;
  customer_role: string;
  institutional_id: string;
  item_name: string;
  portion: PortionSize;
  quantity: number;
  total_price?: number;
  payment_mode?: "pay_at_counter" | "online";
  payment_status?: "pending" | "paid";
  pickup_slot: string;
  counter: string;
  rack_slot?: string;
  status: TokenStatus | "cancelled";
  issued_at: string;
}

interface ApiCounterOrder {
  id: string;
  order_number: string;
  items: { item_id: string; name: string; quantity: number; price: number }[];
  total_amount: number;
  status: CounterStatus;
  created_at: string;
  created_by: string;
}

interface ApiWaste {
  id: string;
  item_id: string;
  item_name: string;
  meal_period: MealPeriod;
  quantity: number;
  unit: string;
  reason: WasteReason;
  recorded_by: string;
  recorded_at: string;
}

interface ApiRedistribution {
  id: string;
  item_id: string;
  item_name: string;
  quantity: number;
  unit: string;
  destination: string;
  recorded_by: string;
  recorded_at: string;
}

interface ApiMenuItem {
  id: string;
  menu_id: string;
  name: string;
  watermark: string;
  subtitle: string;
  description: string;
  category: string;
  artwork: string;
  image_url?: string;
  card_bg: string;
  portions: PortionSize[];
  unit: string;
  price: number;
  counter_price: number;
  calories: number;
  dietary_tag: string;
  prep_tag: string;
  preorder_quota?: number | null;
  remaining_preorder_quota: number;
  orderable_in_advance: boolean;
  is_available?: boolean;
  surplus_discount_pct?: number;
  waste_saved_pct: number;
}

interface ApiMenu {
  id: string;
  menu_date: string;
  meal_type: MealPeriod;
  title: string;
  image_url?: string;
  pre_order_open_at: string;
  pre_order_close_at: string;
  window_status: "open" | "closing_soon" | "closed";
  items: ApiMenuItem[];
  pickup_slots: {
    id: string;
    label: string;
    counter?: string;
    capacity: number;
    booked: number;
  }[];
}

interface ApiFeedback {
  id: string;
  item_name: string;
  user_name: string;
  user_role: string;
  rating: number;
  portion_fit: "Just Right" | "Too Large" | "Too Small";
  comment: string;
  created_at: string;
}

// ---------- Helpers ----------
function formatTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const time = dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (dt.toDateString() === new Date().toDateString()) return time;
  return `${dt.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}

function formatClock24(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "08:00";
  const hh = String(dt.getHours()).padStart(2, "0");
  const mm = String(dt.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError || err instanceof Error) return err.message;
  return fallback;
}

export function getRemainingQty(item: ProductionItem): number {
  return Math.max(
    0,
    item.actualPreparedQty -
      item.servedPreorder -
      item.servedCounter -
      item.wastedQty -
      item.redistributedQty
  );
}

export function getTotalPreorders(item: ProductionItem): number {
  return item.preorderHalf + item.preorderRegular + item.preorderLarge;
}

interface KitchenData {
  production: ProductionItem[];
  tokens: KitchenTokenOrder[];
  counterOrders: CounterOrder[];
  wasteRecords: WasteRecord[];
  redistributionRecords: RedistributionRecord[];
  menus: ManagedMenu[];
  feedback: KitchenFeedbackItem[];
  wasteTrend: WasteTrendPoint[];
  analyticsDemand: AnalyticsDemand | null;
  analyticsOperations: AnalyticsOperations | null;
  analyticsWaste: AnalyticsWaste | null;
}

const EMPTY_DATA: KitchenData = {
  production: [],
  tokens: [],
  counterOrders: [],
  wasteRecords: [],
  redistributionRecords: [],
  menus: [],
  feedback: [],
  wasteTrend: [],
  analyticsDemand: null,
  analyticsOperations: null,
  analyticsWaste: null,
};

const LEGACY_BG_MAP: Record<string, string> = {
  "#C9D89D": "#FAF6F0",
  "#E9F4A3": "#FDE68A",
  "#CFE1CE": "#FED7AA",
  "#EADFC8": "#F5E6D3",
  "#E7C8BA": "#E7D7C1",
};

function normalizeCardBg(bg?: string): string {
  if (!bg) return "#FAF6F0";
  return LEGACY_BG_MAP[bg.toUpperCase()] ?? bg;
}

async function fetchKitchenData(productionDate?: string): Promise<KitchenData> {
  const prodQuery = productionDate
    ? `/api/v1/kitchen/production?menu_date=${encodeURIComponent(productionDate)}`
    : "/api/v1/kitchen/production";
  const [
    production,
    tokens,
    counterOrders,
    waste,
    redistribution,
    menus,
    feedback,
    trend,
    analyticsDemand,
    analyticsOperations,
    analyticsWaste,
  ] = await Promise.all([
    apiFetch<ApiProductionItem[]>(prodQuery),
    apiFetch<ApiToken[]>("/api/v1/kitchen/tokens"),
    apiFetch<ApiCounterOrder[]>("/api/v1/counter-orders"),
    apiFetch<ApiWaste[]>("/api/v1/waste"),
    apiFetch<ApiRedistribution[]>("/api/v1/redistribution"),
    apiFetch<ApiMenu[]>("/api/v1/menus"),
    apiFetch<ApiFeedback[]>("/api/v1/feedback"),
    apiFetch<WasteTrendPoint[]>("/api/v1/analytics/waste-trend?days=7"),
    apiFetch<AnalyticsDemand>("/api/v1/analytics/demand").catch(() => null),
    apiFetch<AnalyticsOperations>("/api/v1/analytics/operations").catch(() => null),
    apiFetch<AnalyticsWaste>("/api/v1/analytics/waste?days=7").catch(() => null),
  ]);

  return {
    production: production.map((p) => ({
      id: p.id,
      menuId: p.menu_id,
      mealPeriod: p.meal_period,
      name: p.name,
      unit: p.unit,
      price: p.price,
      preorderHalf: p.preorder_half,
      preorderRegular: p.preorder_regular,
      preorderLarge: p.preorder_large,
      plannedQty: p.planned_qty,
      actualPreparedQty: p.actual_prepared_qty,
      servedPreorder: p.served_preorder,
      servedCounter: p.served_counter,
      wastedQty: p.wasted_qty,
      redistributedQty: p.redistributed_qty,
      cardBg: normalizeCardBg(p.card_bg),
    })),
    tokens: tokens
      .filter((t) => t.status !== "cancelled")
      .map((t) => ({
        id: t.id,
        tokenCode: t.token_code,
        customerName: t.customer_name,
        customerRole: t.customer_role === "faculty" ? "faculty" : "student",
        institutionalId: t.institutional_id,
        itemName: t.item_name,
        portion: t.portion,
        quantity: t.quantity,
        totalPrice: t.total_price ?? 0,
        paymentMode: t.payment_mode ?? "pay_at_counter",
        paymentStatus: t.payment_status ?? "pending",
        pickupSlot: t.pickup_slot,
        counter: t.counter,
        rackSlot: t.rack_slot ?? "Unassigned",
        status: t.status as TokenStatus,
        issuedAt: formatTime(t.issued_at),
      })),
    counterOrders: counterOrders.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      items: o.items.map((it) => ({
        itemId: it.item_id,
        name: it.name,
        quantity: it.quantity,
        price: it.price,
      })),
      totalAmount: o.total_amount,
      status: o.status,
      createdAt: formatTime(o.created_at),
      createdBy: o.created_by,
    })),
    wasteRecords: waste.map((w) => ({
      id: w.id,
      itemId: w.item_id,
      itemName: w.item_name,
      mealPeriod: w.meal_period,
      quantity: w.quantity,
      unit: w.unit,
      reason: w.reason,
      recordedBy: w.recorded_by,
      recordedAt: formatTime(w.recorded_at),
    })),
    redistributionRecords: redistribution.map((r) => ({
      id: r.id,
      itemId: r.item_id,
      itemName: r.item_name,
      quantity: r.quantity,
      unit: r.unit,
      destination: r.destination,
      recordedBy: r.recorded_by,
      recordedAt: formatTime(r.recorded_at),
    })),
    menus: menus.map((m) => ({
      id: m.id,
      date: m.menu_date,
      mealType: m.meal_type,
      title: m.title,
      imageUrl: m.image_url ?? "",
      openTime: formatTime(m.pre_order_open_at),
      closeTime: formatTime(m.pre_order_close_at),
      openClock: formatClock24(m.pre_order_open_at),
      closeClock: formatClock24(m.pre_order_close_at),
      status: m.window_status,
      itemsCount: m.items.length,
      items: m.items.map((it) => ({
        id: it.id,
        menuId: it.menu_id,
        name: it.name,
        watermark: it.watermark || it.name.split(" ")[0] || "",
        subtitle: it.subtitle,
        description: it.description,
        category: it.category,
        artwork: it.artwork,
        imageUrl: it.image_url ?? "",
        cardBg: normalizeCardBg(it.card_bg),
        portions: it.portions?.length ? it.portions : ["Half", "Regular", "Large"],
        unit: it.unit,
        price: it.price,
        counterPrice: it.counter_price,
        calories: it.calories,
        dietaryTag: it.dietary_tag,
        prepTag: it.prep_tag,
        preorderQuota: it.preorder_quota ?? it.remaining_preorder_quota,
        remainingPreorderQuota: it.remaining_preorder_quota,
        orderableInAdvance: it.orderable_in_advance,
        isAvailable: it.is_available ?? true,
        surplusDiscountPct: it.surplus_discount_pct ?? 0,
        wasteSavedPct: it.waste_saved_pct,
      })),
      slots: m.pickup_slots.map((s) => ({
        id: s.id,
        label: s.label,
        counter: s.counter || "Counter A",
        capacity: s.capacity,
        booked: s.booked,
      })),
    })),
    feedback: feedback.map((f) => ({
      id: f.id,
      itemName: f.item_name,
      userName: f.user_name,
      userRole: f.user_role === "faculty" ? "faculty" : "student",
      rating: f.rating,
      portionFit: f.portion_fit,
      comment: f.comment,
      createdAt: formatTime(f.created_at),
    })),
    wasteTrend: trend.map((t) => ({
      day: t.day,
      prepared: t.prepared,
      wasted: t.wasted,
    })),
    analyticsDemand,
    analyticsOperations,
    analyticsWaste,
  };
}

// Live data refresh interval so new student bookings show up without reloading.
const REFRESH_MS = 20000;

interface KitchenStoreContextValue {
  staffRole: StaffRole;
  staffName: string;
  setStaffRole: (role: StaffRole) => void;
  production: ProductionItem[];
  tokens: KitchenTokenOrder[];
  counterOrders: CounterOrder[];
  wasteRecords: WasteRecord[];
  redistributionRecords: RedistributionRecord[];
  menus: ManagedMenu[];
  feedback: KitchenFeedbackItem[];
  wasteTrend: WasteTrendPoint[];
  analyticsDemand: AnalyticsDemand | null;
  analyticsOperations: AnalyticsOperations | null;
  analyticsWaste: AnalyticsWaste | null;
  isLiveBackend: boolean;
  refresh: () => Promise<void>;
  updateProduction: (
    itemId: string,
    plannedQty: number,
    actualPreparedQty: number
  ) => Promise<void>;
  updateTokenStatus: (tokenId: string, status: TokenStatus) => Promise<void>;
  assignTokenRack: (bookingId: string, rackSlot: string) => Promise<boolean>;
  verifyAndRedeemQr: (
    qrPayload: string,
    options?: { previewOnly?: boolean; confirmPayment?: boolean }
  ) => Promise<QrVerifyResult | null>;
  createCounterOrder: (
    cart: { itemId: string; quantity: number }[]
  ) => Promise<CounterOrder | null>;
  advanceCounterOrder: (orderId: string) => Promise<void>;
  recordWaste: (params: {
    itemId: string;
    quantity: number;
    reason: WasteReason;
  }) => Promise<{ ok: boolean; error?: string }>;
  recordRedistribution: (params: {
    itemId: string;
    quantity: number;
    destination: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  productionDate: string;
  setProductionDate: (menuDate: string) => void;
  toggleMenuStatus: (menuId: string) => Promise<void>;
  addMenu: (params: {
    title: string;
    mealType: MealPeriod;
    menuDate?: string;
    openTime: string;
    closeTime: string;
    imageUrl?: string;
    copyFromLatest?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  scheduleBulkMenus: (params: {
    title: string;
    mealType: MealPeriod;
    scheduleMode: "week" | "month" | "custom";
    startDate?: string;
    daysCount?: number;
    weekdays: number[];
    openTime: string;
    closeTime: string;
    imageUrl?: string;
    sourceMenuId?: string;
    copyFromLatest?: boolean;
    skipExisting?: boolean;
  }) => Promise<{
    ok: boolean;
    createdCount?: number;
    skippedCount?: number;
    error?: string;
  }>;
  updateMenu: (
    menuId: string,
    params: {
      title?: string;
      mealType?: MealPeriod;
      menuDate?: string;
      openTime?: string;
      closeTime?: string;
      imageUrl?: string;
      status?: "open" | "closed";
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteMenu: (menuId: string) => Promise<{ ok: boolean; error?: string }>;
  addMenuItem: (
    menuId: string,
    params: {
      name: string;
      subtitle: string;
      description: string;
      category: string;
      artwork: string;
      imageUrl?: string;
      cardBg: string;
      portions: PortionSize[];
      unit: string;
      price: number;
      counterPrice: number;
      calories: number;
      dietaryTag: string;
      prepTag: string;
      preorderQuota: number;
      orderableInAdvance: boolean;
      isAvailable?: boolean;
      surplusDiscountPct?: number;
      wasteSavedPct: number;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  updateMenuItem: (
    menuId: string,
    itemId: string,
    params: Partial<{
      name: string;
      subtitle: string;
      description: string;
      category: string;
      artwork: string;
      imageUrl: string;
      cardBg: string;
      portions: PortionSize[];
      unit: string;
      price: number;
      counterPrice: number;
      calories: number;
      dietaryTag: string;
      prepTag: string;
      preorderQuota: number;
      orderableInAdvance: boolean;
      isAvailable: boolean;
      surplusDiscountPct: number;
      wasteSavedPct: number;
    }>
  ) => Promise<{ ok: boolean; error?: string }>;
  uploadImage: (
    file: File,
    category: "dishes" | "menus"
  ) => Promise<{ ok: boolean; url?: string; error?: string }>;
  deleteMenuItem: (
    menuId: string,
    itemId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  addPickupSlot: (
    menuId: string,
    params: {
      startTime: string;
      endTime: string;
      counter: string;
      capacity: number;
      label?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  deletePickupSlot: (
    menuId: string,
    slotId: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const KitchenStoreContext = createContext<KitchenStoreContextValue | null>(null);

export function KitchenStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: authUser } = useKitchenAuth();
  const toast = useToast();
  const [staffRole, setStaffRoleState] = useState<StaffRole>("kitchen");
  const [data, setData] = useState<KitchenData>(EMPTY_DATA);
  const [isLiveBackend, setIsLiveBackend] = useState(false);
  const [productionDate, setProductionDate] = useState<string>("");

  const staffName = authUser
    ? authUser.name
    : staffRole === "admin"
    ? "Canteen Admin"
    : "Kitchen Staff";

  const setStaffRole = (role: StaffRole) => {
    setStaffRoleState(role);
  };

  const refresh = useCallback(async () => {
    try {
      setData(await fetchKitchenData(productionDate || undefined));
      setIsLiveBackend(true);
    } catch {
      setIsLiveBackend(false);
    }
  }, [productionDate]);

  const authUserId = authUser?.id;
  useEffect(() => {
    if (!authUserId) return;
    let active = true;
    const load = () =>
      fetchKitchenData(productionDate || undefined)
        .then((next) => {
          if (!active) return;
          setData(next);
          setIsLiveBackend(true);
        })
        .catch(() => {
          if (active) setIsLiveBackend(false);
        });
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authUserId, productionDate]);

  // Runs a write, refreshes everything, and toasts the error on failure.
  const runAction = async (fn: () => Promise<unknown>, failTitle: string) => {
    try {
      await fn();
      await refresh();
      return true;
    } catch (err) {
      toast.error(errorMessage(err, "Request failed."), failTitle);
      return false;
    }
  };

  const updateProduction = async (
    itemId: string,
    plannedQty: number,
    actualPreparedQty: number
  ) => {
    await runAction(
      () =>
        apiFetch(`/api/v1/kitchen/production/${itemId}`, {
          method: "PUT",
          body: JSON.stringify({
            planned_qty: Math.max(0, plannedQty),
            prepared_qty: Math.max(0, actualPreparedQty),
          }),
        }),
      "Production Not Saved"
    );
  };

  const updateTokenStatus = async (tokenId: string, status: TokenStatus) => {
    await runAction(
      () =>
        apiFetch(`/api/v1/kitchen/tokens/${tokenId}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }),
      "Token Update Failed"
    );
  };

  const assignTokenRack = async (bookingId: string, rackSlot: string) => {
    return runAction(
      () =>
        apiFetch(`/api/v1/bookings/${bookingId}/rack`, {
          method: "PATCH",
          body: JSON.stringify({ rack_slot: rackSlot }),
        }),
      "Rack Assignment Failed"
    );
  };

  const verifyAndRedeemQr: KitchenStoreContextValue["verifyAndRedeemQr"] = async (
    qrPayload,
    options
  ) => {
    try {
      const result = await apiFetch<QrVerifyResult>("/api/v1/bookings/verify-qr", {
        method: "POST",
        body: JSON.stringify({
          qr_payload: qrPayload,
          preview_only: options?.previewOnly ?? false,
          confirm_payment: options?.confirmPayment ?? true,
        }),
      });
      if (!options?.previewOnly) {
        await refresh();
      }
      return result;
    } catch (err) {
      toast.error(errorMessage(err, "QR verification failed."), "QR Scan Failed");
      return null;
    }
  };

  const createCounterOrder: KitchenStoreContextValue["createCounterOrder"] =
    async (cart) => {
      if (cart.length === 0) return null;
      try {
        const created = await apiFetch<ApiCounterOrder>("/api/v1/counter-orders", {
          method: "POST",
          body: JSON.stringify({
            items: cart.map((c) => ({
              meal_item_id: c.itemId,
              quantity: c.quantity,
            })),
          }),
        });
        await refresh();
        return {
          id: created.id,
          orderNumber: created.order_number,
          items: created.items.map((it) => ({
            itemId: it.item_id,
            name: it.name,
            quantity: it.quantity,
            price: it.price,
          })),
          totalAmount: created.total_amount,
          status: created.status,
          createdAt: formatTime(created.created_at),
          createdBy: created.created_by,
        };
      } catch (err) {
        toast.error(errorMessage(err, "Could not create order."), "Order Failed");
        return null;
      }
    };

  const advanceCounterOrder = async (orderId: string) => {
    await runAction(
      () =>
        apiFetch(`/api/v1/counter-orders/${orderId}/advance`, {
          method: "PATCH",
        }),
      "Order Update Failed"
    );
  };

  const recordWaste: KitchenStoreContextValue["recordWaste"] = async ({
    itemId,
    quantity,
    reason,
  }) => {
    if (!itemId) return { ok: false, error: "Select a dish first." };
    if (quantity <= 0) {
      return { ok: false, error: "Quantity must be greater than zero." };
    }
    try {
      await apiFetch("/api/v1/waste", {
        method: "POST",
        body: JSON.stringify({ meal_item_id: itemId, quantity, reason }),
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not record waste.") };
    }
  };

  const recordRedistribution: KitchenStoreContextValue["recordRedistribution"] =
    async ({ itemId, quantity, destination }) => {
      if (!itemId) return { ok: false, error: "Select a dish first." };
      if (quantity <= 0) {
        return { ok: false, error: "Quantity must be greater than zero." };
      }
      try {
        await apiFetch("/api/v1/redistribution", {
          method: "POST",
          body: JSON.stringify({ meal_item_id: itemId, quantity, destination }),
        });
        await refresh();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: errorMessage(err, "Could not record redistribution."),
        };
      }
    };

  // Closing is explicit; reopening sets the menu back to "open"
  // ("closing soon" is computed from the cutoff time by the backend).
  const toggleMenuStatus = async (menuId: string) => {
    const menu = data.menus.find((m) => m.id === menuId);
    if (!menu) return;
    const next = menu.status === "closed" ? "open" : "closed";
    await runAction(
      () =>
        apiFetch(`/api/v1/menus/${menuId}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: next }),
        }),
      "Menu Update Failed"
    );
  };

  const addMenu: KitchenStoreContextValue["addMenu"] = async ({
    title,
    mealType,
    menuDate,
    openTime,
    closeTime,
    imageUrl = "",
    copyFromLatest = true,
  }) => {
    try {
      await apiFetch("/api/v1/menus", {
        method: "POST",
        body: JSON.stringify({
          title,
          meal_type: mealType,
          ...(menuDate ? { menu_date: menuDate } : {}),
          open_time: openTime,
          close_time: closeTime,
          image_url: imageUrl,
          copy_from_latest: copyFromLatest,
        }),
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not create menu.") };
    }
  };

  const scheduleBulkMenus: KitchenStoreContextValue["scheduleBulkMenus"] = async ({
    title,
    mealType,
    scheduleMode,
    startDate,
    daysCount = 7,
    weekdays,
    openTime,
    closeTime,
    imageUrl = "",
    sourceMenuId,
    copyFromLatest = true,
    skipExisting = true,
  }) => {
    try {
      const res = await apiFetch<{
        created_count: number;
        skipped_dates: string[];
      }>("/api/v1/menus/bulk-schedule", {
        method: "POST",
        body: JSON.stringify({
          title,
          meal_type: mealType,
          schedule_mode: scheduleMode,
          ...(startDate ? { start_date: startDate } : {}),
          days_count: daysCount,
          weekdays,
          open_time: openTime,
          close_time: closeTime,
          image_url: imageUrl,
          ...(sourceMenuId ? { source_menu_id: sourceMenuId } : {}),
          copy_from_latest: copyFromLatest,
          skip_existing: skipExisting,
        }),
      });
      await refresh();
      return {
        ok: true,
        createdCount: res.created_count,
        skippedCount: res.skipped_dates?.length ?? 0,
      };
    } catch (err) {
      return {
        ok: false,
        error: errorMessage(err, "Could not schedule recurring menus."),
      };
    }
  };

  const updateMenu: KitchenStoreContextValue["updateMenu"] = async (
    menuId,
    { title, mealType, menuDate, openTime, closeTime, imageUrl, status }
  ) => {
    try {
      await apiFetch(`/api/v1/menus/${menuId}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...(title !== undefined ? { title } : {}),
          ...(mealType !== undefined ? { meal_type: mealType } : {}),
          ...(menuDate ? { menu_date: menuDate } : {}),
          ...(openTime !== undefined ? { open_time: openTime } : {}),
          ...(closeTime !== undefined ? { close_time: closeTime } : {}),
          ...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
          ...(status !== undefined ? { status } : {}),
        }),
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not update menu.") };
    }
  };

  const deleteMenu: KitchenStoreContextValue["deleteMenu"] = async (menuId) => {
    try {
      await apiFetch(`/api/v1/menus/${menuId}`, { method: "DELETE" });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not remove menu.") };
    }
  };

  const addMenuItem: KitchenStoreContextValue["addMenuItem"] = async (
    menuId,
    p
  ) => {
    try {
      await apiFetch(`/api/v1/menus/${menuId}/items`, {
        method: "POST",
        body: JSON.stringify({
          name: p.name,
          subtitle: p.subtitle,
          description: p.description,
          category: p.category,
          artwork: p.artwork,
          image_url: p.imageUrl ?? "",
          card_bg: p.cardBg,
          portions: p.portions,
          unit: p.unit,
          price: p.price,
          counter_price: p.counterPrice,
          calories: p.calories,
          dietary_tag: p.dietaryTag,
          prep_tag: p.prepTag,
          preorder_quota: p.preorderQuota,
          orderable_in_advance: p.orderableInAdvance,
          is_available: p.isAvailable ?? true,
          surplus_discount_pct: p.surplusDiscountPct ?? 0,
          waste_saved_pct: p.wasteSavedPct,
        }),
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not add dish.") };
    }
  };

  const updateMenuItem: KitchenStoreContextValue["updateMenuItem"] = async (
    menuId,
    itemId,
    p
  ) => {
    try {
      await apiFetch(`/api/v1/menus/${menuId}/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...(p.name !== undefined ? { name: p.name } : {}),
          ...(p.subtitle !== undefined ? { subtitle: p.subtitle } : {}),
          ...(p.description !== undefined ? { description: p.description } : {}),
          ...(p.category !== undefined ? { category: p.category } : {}),
          ...(p.artwork !== undefined ? { artwork: p.artwork } : {}),
          ...(p.imageUrl !== undefined ? { image_url: p.imageUrl } : {}),
          ...(p.cardBg !== undefined ? { card_bg: p.cardBg } : {}),
          ...(p.portions !== undefined ? { portions: p.portions } : {}),
          ...(p.unit !== undefined ? { unit: p.unit } : {}),
          ...(p.price !== undefined ? { price: p.price } : {}),
          ...(p.counterPrice !== undefined ? { counter_price: p.counterPrice } : {}),
          ...(p.calories !== undefined ? { calories: p.calories } : {}),
          ...(p.dietaryTag !== undefined ? { dietary_tag: p.dietaryTag } : {}),
          ...(p.prepTag !== undefined ? { prep_tag: p.prepTag } : {}),
          ...(p.preorderQuota !== undefined ? { preorder_quota: p.preorderQuota } : {}),
          ...(p.orderableInAdvance !== undefined
            ? { orderable_in_advance: p.orderableInAdvance }
            : {}),
          ...(p.isAvailable !== undefined ? { is_available: p.isAvailable } : {}),
          ...(p.surplusDiscountPct !== undefined
            ? { surplus_discount_pct: p.surplusDiscountPct }
            : {}),
          ...(p.wasteSavedPct !== undefined ? { waste_saved_pct: p.wasteSavedPct } : {}),
        }),
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not update dish.") };
    }
  };

  const deleteMenuItem: KitchenStoreContextValue["deleteMenuItem"] = async (
    menuId,
    itemId
  ) => {
    try {
      await apiFetch(`/api/v1/menus/${menuId}/items/${itemId}`, {
        method: "DELETE",
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not delete dish.") };
    }
  };

  const addPickupSlot: KitchenStoreContextValue["addPickupSlot"] = async (
    menuId,
    p
  ) => {
    try {
      await apiFetch(`/api/v1/menus/${menuId}/slots`, {
        method: "POST",
        body: JSON.stringify({
          start_time: p.startTime,
          end_time: p.endTime,
          counter: p.counter,
          capacity: p.capacity,
          ...(p.label ? { label: p.label } : {}),
        }),
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not add pickup slot.") };
    }
  };

  const deletePickupSlot: KitchenStoreContextValue["deletePickupSlot"] = async (
    menuId,
    slotId
  ) => {
    try {
      await apiFetch(`/api/v1/menus/${menuId}/slots/${slotId}`, {
        method: "DELETE",
      });
      await refresh();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Could not delete pickup slot.") };
    }
  };

  const uploadImage: KitchenStoreContextValue["uploadImage"] = async (
    file,
    category
  ) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);

      const response = await fetch(`${API_BASE_URL}/api/v1/media/upload`, {
        method: "POST",
        headers: { "X-Portal": "staff" },
        body: formData,
        credentials: "include",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        return {
          ok: false,
          error:
            payload && typeof payload.detail === "string"
              ? payload.detail
              : `Upload failed (${response.status})`,
        };
      }
      return { ok: true, url: payload.url };
    } catch (err) {
      return { ok: false, error: errorMessage(err, "Image upload failed.") };
    }
  };

  return (
    <KitchenStoreContext.Provider
      value={{
        staffRole,
        staffName,
        setStaffRole,
        ...data,
        productionDate,
        setProductionDate,
        isLiveBackend,
        refresh,
        updateProduction,
        updateTokenStatus,
        assignTokenRack,
        verifyAndRedeemQr,
        createCounterOrder,
        advanceCounterOrder,
        recordWaste,
        recordRedistribution,
        toggleMenuStatus,
        addMenu,
        scheduleBulkMenus,
        updateMenu,
        deleteMenu,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        addPickupSlot,
        deletePickupSlot,
        uploadImage,
      }}
    >
      {children}
    </KitchenStoreContext.Provider>
  );
}

export function useKitchenStore() {
  const ctx = useContext(KitchenStoreContext);
  if (!ctx) {
    throw new Error("useKitchenStore must be used inside KitchenStoreProvider");
  }
  return ctx;
}
