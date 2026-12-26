"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { apiFetch } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";

export type UserRole = "student" | "faculty";
export type MealPeriod = "breakfast" | "lunch" | "snacks" | "dinner";
export type PortionSize = "Half" | "Regular" | "Large";
export type PaymentMode = "pay_at_counter" | "online";
export type PaymentStatus = "pending" | "paid";
export type BookingStatus =
  | "ordered"
  | "preparing"
  | "ready"
  | "collected"
  | "cancelled";

export type DishArtworkId =
  | "thali"
  | "oat-cappuccino"
  | "matcha-latte"
  | "dosa"
  | "paneer-wrap"
  | "khichdi"
  | "parfait"
  | "masala-chai";

export interface MenuItem {
  id: string;
  menuId: string;
  name: string;
  watermark: string;
  subtitle: string;
  description: string;
  mealPeriod: MealPeriod;
  category: string;
  price: number;
  counterPrice: number;
  rating: number;
  reviewCount: number;
  calories: number;
  prepTag: string;
  dietaryTag: string;
  wasteSavedPct: number;
  remainingPreorderQuota: number;
  unit: string;
  orderableInAdvance: boolean;
  isAvailable: boolean;
  surplusDiscountPct: number;
  portions: PortionSize[];
  cardBg: string;
  artwork: DishArtworkId;
  imageUrl: string;
}

export interface PickupSlot {
  id: string;
  menuId: string;
  label: string;
  windowStart: string;
  windowEnd: string;
  capacity: number;
  booked: number;
  counter: string;
}

export interface MealMenu {
  id: string;
  date: string;
  dateLabel: string;
  mealType: MealPeriod;
  title: string;
  openTime: string;
  closeTime: string;
  cutoffRemaining: string;
  status: "open" | "closing_soon" | "closed";
  imageUrl: string;
}

export interface Booking {
  id: string;
  menuId: string;
  menuTitle: string;
  mealType: MealPeriod;
  dateLabel: string;
  itemId: string;
  itemName: string;
  artwork: DishArtworkId;
  portion: PortionSize;
  quantity: number;
  totalPrice: number;
  paymentMode: PaymentMode;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  tokenCode: string;
  issuedAt: string;
  redeemedAt?: string;
  pickupSlotLabel: string;
  counter: string;
  rackSlot: string;
  queuePosition?: number;
  estWaitMins?: number;
  cutoffAt: string;
  canCancel: boolean;
  feedbackSubmitted: boolean;
}

export interface CartItem {
  id: string;
  item: MenuItem;
  portion: PortionSize;
  quantity: number;
  slot: PickupSlot;
  choiceNotes: string;
}

export interface BookingTokenDetail {
  booking_id: string;
  token_code: string;
  token_status: "active" | "redeemed" | "invalidated";
  booking_status: BookingStatus;
  issued_at: string;
  redeemed_at: string | null;
  pickup_slot_label: string;
  counter: string;
  rack_slot: string;
  item_name: string;
  portion: PortionSize;
  quantity: number;
  total_price: number;
  payment_mode: PaymentMode;
  payment_status: PaymentStatus;
  qr_payload: string;
}

export interface FeedbackEntry {
  id: string;
  bookingId: string;
  itemName: string;
  rating: number;
  portionFit: "Just Right" | "Too Large" | "Too Small";
  comment: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: "reminder" | "ready" | "waste_impact" | "feedback";
  title: string;
  message: string;
  sentAt: string;
  read: boolean;
}

export interface StudentUser {
  id: string;
  institutionalId: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  mealsPreordered: number;
  foodWasteSavedKg: number;
  onTimePickups: number;
}

interface ApiMealItem {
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
  remaining_preorder_quota: number;
  orderable_in_advance: boolean;
  is_available?: boolean;
  surplus_discount_pct?: number;
  rating: number;
  review_count: number;
  waste_saved_pct: number;
  meal_period: MealPeriod;
}

interface ApiPickupSlot {
  id: string;
  menu_id: string;
  label: string;
  window_start: string;
  window_end: string;
  counter: string;
  capacity: number;
  booked: number;
}

interface ApiMenuSummary {
  id: string;
  menu_date: string;
  meal_type: MealPeriod;
  title: string;
  image_url?: string;
  pre_order_open_at: string;
  pre_order_close_at: string;
  window_status: "open" | "closing_soon" | "closed";
  cutoff_remaining: string;
  items: ApiMealItem[];
  pickup_slots: ApiPickupSlot[];
}

interface ApiBookingOut {
  id: string;
  user_id: string;
  menu_id: string;
  menu_title: string;
  meal_type: MealPeriod;
  menu_date: string;
  meal_item_id: string;
  item_name: string;
  artwork: string;
  portion: PortionSize;
  quantity: number;
  total_price: number;
  payment_mode?: PaymentMode;
  payment_status?: PaymentStatus;
  choice_notes: string;
  status: BookingStatus;
  token_code: string;
  issued_at: string;
  redeemed_at: string | null;
  pickup_slot_id: string;
  pickup_slot_label: string;
  counter: string;
  rack_slot?: string;
  queue_position: number | null;
  est_wait_mins: number | null;
  cutoff_at: string;
  can_cancel: boolean;
  feedback_submitted: boolean;
  created_at: string;
}

const VALID_ARTWORKS: DishArtworkId[] = [
  "thali",
  "oat-cappuccino",
  "matcha-latte",
  "dosa",
  "paneer-wrap",
  "khichdi",
  "parfait",
  "masala-chai",
];

function safeArtwork(name: string): DishArtworkId {
  return VALID_ARTWORKS.includes(name as DishArtworkId)
    ? (name as DishArtworkId)
    : "thali";
}

function formatTimeShort(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function toLocalIso(dt: Date): string {
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatDateLabel(dateStr: string): string {
  const now = new Date();
  const today = toLocalIso(now);
  if (dateStr === today) return "Today";
  const tmrw = new Date(now);
  tmrw.setDate(now.getDate() + 1);
  if (dateStr === toLocalIso(tmrw)) return "Tomorrow";
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString([], { month: "short", day: "numeric" });
}

const INITIAL_USER: StudentUser = {
  id: "usr-stu-01",
  institutionalId: "STU-2026-0418",
  name: "Emma Clarke",
  email: "emma.clarke@campus.edu",
  role: "student",
  department: "Computer Science • Year 3",
  mealsPreordered: 28,
  foodWasteSavedKg: 4.6,
  onTimePickups: 26,
};

interface StudentStoreContextValue {
  user: StudentUser;
  menus: MealMenu[];
  menuItems: MenuItem[];
  pickupSlots: PickupSlot[];
  bookings: Booking[];
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  feedbackList: FeedbackEntry[];
  notifications: AppNotification[];
  selectedItem: MenuItem | null;
  loadingData: boolean;
  isLiveBackend: boolean;
  setSelectedItem: (item: MenuItem | null) => void;
  refreshLiveData: () => Promise<void>;
  addToCart: (params: {
    item: MenuItem;
    portion: PortionSize;
    quantity: number;
    slot: PickupSlot;
    choiceNotes?: string;
  }) => void;
  updateCartItemQty: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  checkoutCart: (paymentMode?: PaymentMode) => Promise<Booking[]>;
  placeBooking: (params: {
    item: MenuItem;
    portion: PortionSize;
    quantity: number;
    slot: PickupSlot;
    choiceNotes?: string;
    paymentMode?: PaymentMode;
  }) => Promise<Booking>;
  cancelBooking: (bookingId: string) => Promise<void>;
  fetchBookingToken: (bookingId: string) => Promise<BookingTokenDetail | null>;
  advanceBookingStatus: (bookingId: string) => void;
  submitFeedback: (params: {
    bookingId: string;
    rating: number;
    portionFit: "Just Right" | "Too Large" | "Too Small";
    comment: string;
  }) => Promise<void>;
  markAllNotificationsRead: () => void;
  switchUserRole: (role: UserRole) => void;
}

const StudentStoreContext = createContext<StudentStoreContextValue | null>(null);

const PORTION_MULTIPLIER: Record<PortionSize, number> = {
  Half: 0.75,
  Regular: 1,
  Large: 1.3,
};

export function getPortionPrice(
  basePrice: number,
  portion: PortionSize,
  surplusDiscountPct = 0
): number {
  const raw = basePrice * PORTION_MULTIPLIER[portion];
  return Math.round((raw * (100 - Math.max(0, surplusDiscountPct))) / 100);
}

function mapApiBooking(b: ApiBookingOut): Booking {
  return {
    id: b.id,
    menuId: b.menu_id,
    menuTitle: b.menu_title,
    mealType: b.meal_type,
    dateLabel: formatDateLabel(b.menu_date),
    itemId: b.meal_item_id,
    itemName: b.item_name,
    artwork: safeArtwork(b.artwork),
    portion: b.portion,
    quantity: b.quantity,
    totalPrice: b.total_price,
    paymentMode: b.payment_mode ?? "pay_at_counter",
    paymentStatus: b.payment_status ?? "pending",
    status: b.status,
    tokenCode: b.token_code,
    issuedAt: formatTimeShort(b.issued_at),
    redeemedAt: b.redeemed_at ? formatTimeShort(b.redeemed_at) : undefined,
    pickupSlotLabel: b.pickup_slot_label,
    counter: b.counter,
    rackSlot: b.rack_slot ?? "Unassigned",
    queuePosition: b.queue_position ?? undefined,
    estWaitMins: b.est_wait_mins ?? undefined,
    cutoffAt: formatTimeShort(b.cutoff_at),
    canCancel: b.can_cancel,
    feedbackSubmitted: b.feedback_submitted,
  };
}

interface ApiFeedbackOut {
  id: string;
  booking_id: string;
  item_name: string;
  rating: number;
  portion_fit: "Just Right" | "Too Large" | "Too Small";
  comment: string;
  created_at: string;
}

function mapApiFeedback(f: ApiFeedbackOut): FeedbackEntry {
  return {
    id: f.id,
    bookingId: f.booking_id,
    itemName: f.item_name,
    rating: f.rating,
    portionFit: f.portion_fit,
    comment: f.comment,
    createdAt: `${formatDateLabel(f.created_at.slice(0, 10))}, ${formatTimeShort(f.created_at)}`,
  };
}

interface ApiNotificationOut {
  id: string;
  type: "reminder" | "ready" | "waste_impact" | "feedback";
  title: string;
  message: string;
  is_read: boolean;
  sent_at: string;
}

interface StudentData {
  menus: MealMenu[];
  menuItems: MenuItem[];
  pickupSlots: PickupSlot[];
  bookings: Booking[];
  feedbackList: FeedbackEntry[];
  notifications: AppNotification[];
}

async function fetchStudentData(): Promise<StudentData> {
  const [apiMenus, apiBookings, apiFeedback, apiNotifs] = await Promise.all([
    apiFetch<ApiMenuSummary[]>("/api/v1/menus"),
    apiFetch<ApiBookingOut[]>("/api/v1/bookings"),
    apiFetch<ApiFeedbackOut[]>("/api/v1/feedback/mine"),
    apiFetch<ApiNotificationOut[]>("/api/v1/notifications").catch(() => []),
  ]);

  return {
    menus: apiMenus.map((m) => ({
      id: m.id,
      date: m.menu_date,
      dateLabel: formatDateLabel(m.menu_date),
      mealType: m.meal_type,
      title: m.title,
      openTime: formatTimeShort(m.pre_order_open_at),
      closeTime: formatTimeShort(m.pre_order_close_at),
      cutoffRemaining: m.cutoff_remaining,
      status: m.window_status,
      imageUrl: m.image_url ?? "",
    })),
    menuItems: apiMenus.flatMap((m) =>
      m.items.map((it) => ({
        id: it.id,
        menuId: it.menu_id,
        name: it.name,
        watermark: it.watermark || it.name.split(" ")[0],
        subtitle: it.subtitle,
        description: it.description,
        mealPeriod: it.meal_period,
        category: it.category,
        price: it.price,
        counterPrice: it.counter_price,
        rating: it.rating,
        reviewCount: it.review_count,
        calories: it.calories,
        prepTag: it.prep_tag,
        dietaryTag: it.dietary_tag,
        wasteSavedPct: it.waste_saved_pct,
        remainingPreorderQuota: it.remaining_preorder_quota,
        unit: it.unit,
        orderableInAdvance: it.orderable_in_advance,
        isAvailable: it.is_available ?? true,
        surplusDiscountPct: it.surplus_discount_pct ?? 0,
        portions: it.portions,
        cardBg:
          (
            {
              "#C9D89D": "#FFFFFF",
              "#E9F4A3": "#FDE68A",
              "#CFE1CE": "#FED7AA",
              "#EADFC8": "#F4F4F5",
              "#E7C8BA": "#FFF7ED",
            } as Record<string, string>
          )[(it.card_bg || "").toUpperCase()] ??
          (it.card_bg || "#FFFFFF"),
        artwork: safeArtwork(it.artwork),
        imageUrl: it.image_url ?? "",
      }))
    ),
    pickupSlots: apiMenus.flatMap((m) =>
      m.pickup_slots.map((s) => ({
        id: s.id,
        menuId: s.menu_id,
        label: s.label,
        windowStart: formatTimeShort(s.window_start),
        windowEnd: formatTimeShort(s.window_end),
        capacity: s.capacity,
        booked: s.booked,
        counter: s.counter,
      }))
    ),
    bookings: apiBookings.map(mapApiBooking),
    feedbackList: apiFeedback.map(mapApiFeedback),
    notifications: apiNotifs.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      sentAt: `${formatDateLabel(n.sent_at.slice(0, 10))}, ${formatTimeShort(n.sent_at)}`,
      read: n.is_read,
    })),
  };
}

const BACKEND_OFFLINE_MESSAGE =
  "Not connected to the campus server. Check that the backend is running and refresh.";

const CART_STORAGE_KEY = "verdant_cart_v1";
const EMPTY_CART: CartItem[] = [];
const cartListeners = new Set<() => void>();
let cachedCartRaw: string | null = null;
let cachedCartSnapshot: CartItem[] = EMPTY_CART;

function subscribeCart(listener: () => void): () => void {
  cartListeners.add(listener);
  return () => cartListeners.delete(listener);
}

function getCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.sessionStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedCartRaw) return cachedCartSnapshot;
    cachedCartRaw = raw;
    if (!raw) {
      cachedCartSnapshot = EMPTY_CART;
      return cachedCartSnapshot;
    }
    const parsed = JSON.parse(raw) as CartItem[];
    cachedCartSnapshot = Array.isArray(parsed) ? parsed : EMPTY_CART;
    return cachedCartSnapshot;
  } catch {
    return EMPTY_CART;
  }
}

function writeCartSnapshot(updater: (prev: CartItem[]) => CartItem[]): void {
  const current = getCartSnapshot();
  const next = updater(current);
  try {
    const raw = JSON.stringify(next);
    cachedCartRaw = raw;
    cachedCartSnapshot = next;
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(CART_STORAGE_KEY, raw);
    }
  } catch {
    cachedCartSnapshot = next;
  }
  cartListeners.forEach((fn) => fn());
}

export function StudentStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: authUser, isAuthenticated } = useAuth();
  const [fallbackUser, setFallbackUser] = useState<StudentUser>(INITIAL_USER);
  const [menus, setMenus] = useState<MealMenu[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [pickupSlots, setPickupSlots] = useState<PickupSlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const cart = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    () => EMPTY_CART
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [isLiveBackend, setIsLiveBackend] = useState(false);

  const user: StudentUser = authUser
    ? {
        id: authUser.id,
        institutionalId: authUser.institutional_id,
        name: authUser.name,
        email: authUser.email,
        role: authUser.role === "faculty" ? "faculty" : "student",
        department: authUser.department || "Campus Member",
        mealsPreordered: bookings.filter((b) => b.status !== "cancelled").length,
        foodWasteSavedKg: Number(
          (bookings.filter((b) => b.status !== "cancelled").length * 0.18).toFixed(2)
        ),
        onTimePickups: bookings.filter((b) => b.status === "collected").length,
      }
    : fallbackUser;

  const applyData = useCallback((data: StudentData) => {
    setMenus(data.menus);
    setMenuItems(data.menuItems);
    setPickupSlots(data.pickupSlots);
    setBookings(data.bookings);
    setFeedbackList(data.feedbackList);
    setNotifications(data.notifications);
    setIsLiveBackend(true);
  }, []);

  const refreshLiveData = useCallback(async () => {
    if (!isAuthenticated) {
      setIsLiveBackend(false);
      return;
    }

    setLoadingData(true);
    try {
      applyData(await fetchStudentData());
    } catch {
      setIsLiveBackend(false);
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, applyData]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      return () => {
        active = false;
      };
    }

    fetchStudentData()
      .then((data) => {
        if (active) applyData(data);
      })
      .catch(() => {
        if (active) setIsLiveBackend(false);
      });

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchStudentData()
          .then((data) => {
            if (active) applyData(data);
          })
          .catch(() => {});
      }
    }, 20000);

    const onFocus = () => {
      void fetchStudentData()
        .then((data) => {
          if (active) applyData(data);
        })
        .catch(() => {});
    };
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [isAuthenticated, applyData]);

  const addToCart: StudentStoreContextValue["addToCart"] = ({
    item,
    portion,
    quantity,
    slot,
    choiceNotes = "",
  }) => {
    const key = `${item.id}:${portion}:${slot.id}`;
    writeCartSnapshot((prev) => {
      const existing = prev.find((c) => c.id === key);
      if (existing) {
        return prev.map((c) =>
          c.id === key
            ? {
                ...c,
                quantity: Math.min(5, c.quantity + quantity),
                choiceNotes: choiceNotes || c.choiceNotes,
              }
            : c
        );
      }
      return [...prev, { id: key, item, portion, quantity, slot, choiceNotes }];
    });
  };

  const updateCartItemQty = (cartItemId: string, delta: number) => {
    writeCartSnapshot((prev) =>
      prev
        .map((c) =>
          c.id === cartItemId
            ? { ...c, quantity: Math.min(5, Math.max(0, c.quantity + delta)) }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const removeFromCart = (cartItemId: string) => {
    writeCartSnapshot((prev) => prev.filter((c) => c.id !== cartItemId));
  };

  const clearCart = () => writeCartSnapshot(() => EMPTY_CART);

  const checkoutCart: StudentStoreContextValue["checkoutCart"] = async (
    paymentMode = "online"
  ) => {
    if (!isAuthenticated || !isLiveBackend) {
      throw new Error(BACKEND_OFFLINE_MESSAGE);
    }
    if (cart.length === 0) {
      throw new Error("Your cart is empty.");
    }
    const createdList = await apiFetch<ApiBookingOut[]>(
      "/api/v1/bookings/checkout-cart",
      {
        method: "POST",
        body: JSON.stringify({
          payment_mode: paymentMode,
          items: cart.map((c) => ({
            menu_id: c.item.menuId,
            meal_item_id: c.item.id,
            pickup_slot_id: c.slot.id,
            portion: c.portion,
            quantity: c.quantity,
            choice_notes: c.choiceNotes,
          })),
        }),
      }
    );
    const mapped = createdList.map(mapApiBooking);
    setBookings((prev) => [...mapped, ...prev]);
    writeCartSnapshot(() => EMPTY_CART);
    setCartOpen(false);
    void refreshLiveData();
    return mapped;
  };

  const placeBooking: StudentStoreContextValue["placeBooking"] = async ({
    item,
    portion,
    quantity,
    slot,
    choiceNotes = "",
    paymentMode = "online",
  }) => {
    if (!isAuthenticated || !isLiveBackend) {
      throw new Error(BACKEND_OFFLINE_MESSAGE);
    }
    const createdApi = await apiFetch<ApiBookingOut>("/api/v1/bookings", {
      method: "POST",
      body: JSON.stringify({
        menu_id: item.menuId,
        meal_item_id: item.id,
        pickup_slot_id: slot.id,
        portion,
        quantity,
        choice_notes: choiceNotes,
        payment_mode: paymentMode,
      }),
    });
    const mapped = mapApiBooking(createdApi);
    setBookings((prev) => [mapped, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        type: "waste_impact",
        title: `Token ${mapped.tokenCode} Issued`,
        message: `${quantity}x ${item.name} (${portion}) reserved for ${slot.label} at ${slot.counter}. Pre-paid ₹${mapped.totalPrice}.`,
        sentAt: "Just now",
        read: false,
      },
      ...prev,
    ]);
    void refreshLiveData();
    return mapped;
  };

  const cancelBooking = async (bookingId: string) => {
    if (!isAuthenticated || !isLiveBackend) {
      throw new Error(BACKEND_OFFLINE_MESSAGE);
    }
    const updated = await apiFetch<ApiBookingOut>(
      `/api/v1/bookings/${bookingId}/cancel`,
      { method: "PATCH" }
    );
    const mapped = mapApiBooking(updated);
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? mapped : b)));
    void refreshLiveData();
  };

  const fetchBookingToken = async (
    bookingId: string
  ): Promise<BookingTokenDetail | null> => {
    if (!isAuthenticated || !isLiveBackend) return null;
    try {
      return await apiFetch<BookingTokenDetail>(
        `/api/v1/bookings/${bookingId}/token`
      );
    } catch {
      return null;
    }
  };

  const advanceBookingStatus = (bookingId: string) => {
    const order: BookingStatus[] = [
      "ordered",
      "preparing",
      "ready",
      "collected",
    ];
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId || b.status === "cancelled") return b;
        const idx = order.indexOf(b.status);
        if (idx === -1 || idx >= order.length - 1) return b;
        const nextStatus = order[idx + 1];
        return {
          ...b,
          status: nextStatus,
          canCancel: nextStatus === "ordered",
          redeemedAt: nextStatus === "collected" ? "Just now" : b.redeemedAt,
        };
      })
    );
  };

  const submitFeedback: StudentStoreContextValue["submitFeedback"] = async ({
    bookingId,
    rating,
    portionFit,
    comment,
  }) => {
    if (!isAuthenticated || !isLiveBackend) {
      throw new Error(BACKEND_OFFLINE_MESSAGE);
    }
    const created = await apiFetch<ApiFeedbackOut>("/api/v1/feedback", {
      method: "POST",
      body: JSON.stringify({
        booking_id: bookingId,
        rating,
        portion_fit: portionFit,
        comment,
      }),
    });
    setFeedbackList((prev) => [mapApiFeedback(created), ...prev]);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, feedbackSubmitted: true } : b
      )
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (isAuthenticated && isLiveBackend) {
      void apiFetch("/api/v1/notifications/read-all", { method: "PATCH" }).catch(
        () => undefined
      );
    }
  };

  const switchUserRole = (role: UserRole) => {
    if (role === "faculty") {
      setFallbackUser({
        id: "usr-fac-02",
        institutionalId: "FAC-2026-0112",
        name: "Dr. Aria Menon",
        email: "aria.menon@campus.edu",
        role: "faculty",
        department: "Environmental Engineering",
        mealsPreordered: 41,
        foodWasteSavedKg: 7.4,
        onTimePickups: 40,
      });
    } else {
      setFallbackUser(INITIAL_USER);
    }
  };

  return (
    <StudentStoreContext.Provider
      value={{
        user,
        menus,
        menuItems,
        pickupSlots,
        bookings,
        cart,
        cartOpen,
        setCartOpen,
        feedbackList,
        notifications,
        selectedItem,
        loadingData,
        isLiveBackend,
        setSelectedItem,
        refreshLiveData,
        addToCart,
        updateCartItemQty,
        removeFromCart,
        clearCart,
        checkoutCart,
        placeBooking,
        cancelBooking,
        fetchBookingToken,
        advanceBookingStatus,
        submitFeedback,
        markAllNotificationsRead,
        switchUserRole,
      }}
    >
      {children}
    </StudentStoreContext.Provider>
  );
}

export function useStudentStore() {
  const ctx = useContext(StudentStoreContext);
  if (!ctx) {
    throw new Error("useStudentStore must be used inside StudentStoreProvider");
  }
  return ctx;
}
