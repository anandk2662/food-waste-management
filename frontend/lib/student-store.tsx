"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiFetch } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";

export type UserRole = "student" | "faculty";
export type MealPeriod = "breakfast" | "lunch" | "snacks" | "dinner";
export type PortionSize = "Half" | "Regular" | "Large";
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
  portions: PortionSize[];
  cardBg: string;
  artwork: DishArtworkId;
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
  choice_notes: string;
  status: BookingStatus;
  token_code: string;
  issued_at: string;
  redeemed_at: string | null;
  pickup_slot_id: string;
  pickup_slot_label: string;
  counter: string;
  rack_slot: string;
  queue_position: number | null;
  est_wait_mins: number | null;
  cutoff_at: string;
  can_cancel: boolean;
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

function formatDateLabel(dateStr: string): string {
  const today = new Date().toISOString().slice(0, 10);
  if (dateStr === today) return "Today";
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

export const MEAL_MENUS: MealMenu[] = [
  {
    id: "menu-today-breakfast",
    date: "2026-11-29",
    dateLabel: "Today",
    mealType: "breakfast",
    title: "Morning Kitchen",
    openTime: "06:30 AM",
    closeTime: "08:45 AM",
    cutoffRemaining: "Closed for Today",
    status: "closed",
  },
  {
    id: "menu-today-lunch",
    date: "2026-11-29",
    dateLabel: "Today",
    mealType: "lunch",
    title: "Midday Harvest Lunch",
    openTime: "08:00 AM",
    closeTime: "11:15 AM",
    cutoffRemaining: "37 mins left to pre-order",
    status: "closing_soon",
  },
  {
    id: "menu-today-snacks",
    date: "2026-11-29",
    dateLabel: "Today",
    mealType: "snacks",
    title: "Campus Brew & Bites",
    openTime: "11:00 AM",
    closeTime: "03:30 PM",
    cutoffRemaining: "Open until 03:30 PM",
    status: "open",
  },
  {
    id: "menu-today-dinner",
    date: "2026-11-29",
    dateLabel: "Today",
    mealType: "dinner",
    title: "Evening Comfort Bowl",
    openTime: "02:00 PM",
    closeTime: "06:30 PM",
    cutoffRemaining: "Open until 06:30 PM",
    status: "open",
  },
];

export const PICKUP_SLOTS: PickupSlot[] = [
  {
    id: "slot-1",
    menuId: "menu-today-lunch",
    label: "12:15 – 12:30 PM",
    windowStart: "12:15 PM",
    windowEnd: "12:30 PM",
    capacity: 60,
    booked: 48,
    counter: "Counter A",
  },
  {
    id: "slot-2",
    menuId: "menu-today-lunch",
    label: "12:30 – 12:45 PM",
    windowStart: "12:30 PM",
    windowEnd: "12:45 PM",
    capacity: 60,
    booked: 53,
    counter: "Counter A",
  },
  {
    id: "slot-3",
    menuId: "menu-today-lunch",
    label: "12:45 – 01:00 PM",
    windowStart: "12:45 PM",
    windowEnd: "01:00 PM",
    capacity: 60,
    booked: 31,
    counter: "Counter B",
  },
  {
    id: "slot-4",
    menuId: "menu-today-snacks",
    label: "04:00 – 04:20 PM",
    windowStart: "04:00 PM",
    windowEnd: "04:20 PM",
    capacity: 50,
    booked: 22,
    counter: "Brew Bar",
  },
  {
    id: "slot-5",
    menuId: "menu-today-snacks",
    label: "04:20 – 04:40 PM",
    windowStart: "04:20 PM",
    windowEnd: "04:40 PM",
    capacity: 50,
    booked: 18,
    counter: "Brew Bar",
  },
  {
    id: "slot-6",
    menuId: "menu-today-dinner",
    label: "07:30 – 07:50 PM",
    windowStart: "07:30 PM",
    windowEnd: "07:50 PM",
    capacity: 55,
    booked: 26,
    counter: "Counter A",
  },
];

export const MENU_ITEMS: MenuItem[] = [
  {
    id: "item-thali",
    menuId: "menu-today-lunch",
    name: "Garden Grain Thali",
    watermark: "Thali",
    subtitle: "Chef's Choice • Low Waste",
    description:
      "Seasonal herb-roasted vegetables, slow-simmered dal tadka, jeera millet rice, 2 whole-wheat phulkas, and mint raita.",
    mealPeriod: "lunch",
    category: "Bowls & Thali",
    price: 75,
    counterPrice: 95,
    rating: 4.9,
    reviewCount: 312,
    calories: 540,
    prepTag: "Smart Pick",
    dietaryTag: "Veg • High Protein",
    wasteSavedPct: 94,
    remainingPreorderQuota: 24,
    unit: "plate",
    orderableInAdvance: true,
    portions: ["Half", "Regular", "Large"],
    cardBg: "#C9D89D",
    artwork: "thali",
  },
  {
    id: "item-paneer-wrap",
    menuId: "menu-today-lunch",
    name: "Herb Paneer Wrap",
    watermark: "Paneer",
    subtitle: "Campus Favorite",
    description:
      "Char-grilled cottage cheese tossed in coriander-mint glaze with crunchy greens and pickled onions inside a multigrain flatbread.",
    mealPeriod: "lunch",
    category: "Wraps & Mains",
    price: 65,
    counterPrice: 80,
    rating: 4.8,
    reviewCount: 230,
    calories: 430,
    prepTag: "Fast Pickup",
    dietaryTag: "Veg • Fresh",
    wasteSavedPct: 91,
    remainingPreorderQuota: 18,
    unit: "wrap",
    orderableInAdvance: true,
    portions: ["Half", "Regular", "Large"],
    cardBg: "#E7C8BA",
    artwork: "paneer-wrap",
  },
  {
    id: "item-khichdi",
    menuId: "menu-today-dinner",
    name: "Millet Moong Khichdi",
    watermark: "Khichdi",
    subtitle: "Zero-Surplus Bowl",
    description:
      "Warm foxtail millet & yellow moong dal tempered with cumin, curry leaves, roasted garlic, and farm ghee.",
    mealPeriod: "dinner",
    category: "Bowls & Thali",
    price: 60,
    counterPrice: 75,
    rating: 4.7,
    reviewCount: 164,
    calories: 390,
    prepTag: "Eco Pick",
    dietaryTag: "Gluten-Free • Light",
    wasteSavedPct: 96,
    remainingPreorderQuota: 32,
    unit: "bowl",
    orderableInAdvance: true,
    portions: ["Half", "Regular", "Large"],
    cardBg: "#EADFC8",
    artwork: "khichdi",
  },
  {
    id: "item-oat-cappuccino",
    menuId: "menu-today-snacks",
    name: "Oat Cappuccino",
    watermark: "Cappu",
    subtitle: "Barista's Choice",
    description:
      "Smooth double-shot campus roast espresso balanced with steamed oat milk and a light microfoam layer.",
    mealPeriod: "snacks",
    category: "Hot Brews",
    price: 45,
    counterPrice: 60,
    rating: 4.8,
    reviewCount: 230,
    calories: 140,
    prepTag: "AI pick",
    dietaryTag: "Oat Milk • Vegan",
    wasteSavedPct: 89,
    remainingPreorderQuota: 29,
    unit: "cup",
    orderableInAdvance: true,
    portions: ["Half", "Regular", "Large"],
    cardBg: "#E7C8BA",
    artwork: "oat-cappuccino",
  },
  {
    id: "item-matcha-latte",
    menuId: "menu-today-snacks",
    name: "Iced Matcha Latte",
    watermark: "Matcha",
    subtitle: "Leafy Signature",
    description:
      "Stone-ground ceremonial matcha whisked over chilled almond-oat milk with lightly toasted pistachio crumble.",
    mealPeriod: "snacks",
    category: "Cold Brews",
    price: 55,
    counterPrice: 70,
    rating: 4.9,
    reviewCount: 185,
    calories: 165,
    prepTag: "Trending",
    dietaryTag: "Plant Milk • Antioxidant",
    wasteSavedPct: 92,
    remainingPreorderQuota: 19,
    unit: "cup",
    orderableInAdvance: true,
    portions: ["Half", "Regular", "Large"],
    cardBg: "#E9F4A3",
    artwork: "matcha-latte",
  },
  {
    id: "item-dosa",
    menuId: "menu-today-breakfast",
    name: "Crispy Masala Dosa",
    watermark: "Dosa",
    subtitle: "Morning Classic",
    description:
      "Fermented rice-lentil crepe filled with spiced turmeric potato mash, served with coconut chutney and hot sambar.",
    mealPeriod: "breakfast",
    category: "Breakfast",
    price: 55,
    counterPrice: 70,
    rating: 4.9,
    reviewCount: 412,
    calories: 410,
    prepTag: "Top Rated",
    dietaryTag: "Veg • Fermented",
    wasteSavedPct: 95,
    remainingPreorderQuota: 0,
    unit: "plate",
    orderableInAdvance: true,
    portions: ["Half", "Regular", "Large"],
    cardBg: "#CFE1CE",
    artwork: "dosa",
  },
  {
    id: "item-parfait",
    menuId: "menu-today-snacks",
    name: "Granola Berry Parfait",
    watermark: "Parfait",
    subtitle: "Smart Portion Cup",
    description:
      "Thick Greek curd layered with honey-toasted oats, chia seeds, seasonal berries, and mint leaf.",
    mealPeriod: "snacks",
    category: "Snacks & Bowls",
    price: 50,
    counterPrice: 65,
    rating: 4.6,
    reviewCount: 98,
    calories: 260,
    prepTag: "Light Bite",
    dietaryTag: "Probiotic • High Fiber",
    wasteSavedPct: 90,
    remainingPreorderQuota: 15,
    unit: "cup",
    orderableInAdvance: true,
    portions: ["Half", "Regular"],
    cardBg: "#CFE1CE",
    artwork: "parfait",
  },
  {
    id: "item-chai",
    menuId: "menu-today-dinner",
    name: "Cardamom Masala Chai",
    watermark: "Chai",
    subtitle: "Evening Brew",
    description:
      "Freshly crushed ginger, green cardamom, and Assam tea simmered to order in small zero-waste batches.",
    mealPeriod: "dinner",
    category: "Hot Brews",
    price: 25,
    counterPrice: 35,
    rating: 4.9,
    reviewCount: 520,
    calories: 95,
    prepTag: "Campus Classic",
    dietaryTag: "Fresh Brewed",
    wasteSavedPct: 98,
    remainingPreorderQuota: 40,
    unit: "cup",
    orderableInAdvance: true,
    portions: ["Half", "Regular", "Large"],
    cardBg: "#EADFC8",
    artwork: "masala-chai",
  },
];

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: "bk-1024",
    menuId: "menu-today-lunch",
    menuTitle: "Midday Harvest Lunch",
    mealType: "lunch",
    dateLabel: "Today, 29 Nov",
    itemId: "item-thali",
    itemName: "Garden Grain Thali",
    artwork: "thali",
    portion: "Regular",
    quantity: 1,
    totalPrice: 75,
    status: "ready",
    tokenCode: "FWR-LCH-4829",
    issuedAt: "09:42 AM",
    pickupSlotLabel: "12:30 – 12:45 PM",
    counter: "Counter A",
    rackSlot: "Rack B - Shelf 3",
    queuePosition: 2,
    estWaitMins: 2,
    cutoffAt: "11:15 AM",
    canCancel: true,
    feedbackSubmitted: false,
  },
  {
    id: "bk-1019",
    menuId: "menu-today-breakfast",
    menuTitle: "Morning Kitchen",
    mealType: "breakfast",
    dateLabel: "Today, 29 Nov",
    itemId: "item-dosa",
    itemName: "Crispy Masala Dosa",
    artwork: "dosa",
    portion: "Regular",
    quantity: 1,
    totalPrice: 55,
    status: "collected",
    tokenCode: "FWR-BRK-1104",
    issuedAt: "Yesterday, 09:10 PM",
    redeemedAt: "08:22 AM",
    pickupSlotLabel: "08:15 – 08:30 AM",
    counter: "Counter B",
    rackSlot: "Unassigned",
    cutoffAt: "07:30 AM",
    canCancel: false,
    feedbackSubmitted: false,
  },
];

const INITIAL_FEEDBACK: FeedbackEntry[] = [
  {
    id: "fb-1",
    bookingId: "bk-0998",
    itemName: "Oat Cappuccino",
    rating: 5,
    portionFit: "Just Right",
    comment: "Zero queue at the Brew Bar and perfect foam temperature!",
    createdAt: "Yesterday, 04:30 PM",
  },
];

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-1",
    type: "ready",
    title: "Meal Ready for Pickup!",
    message:
      "Your Garden Grain Thali (Token FWR-LCH-4829) is plated at Counter A. Est. wait: 2 mins.",
    sentAt: "Just now",
    read: false,
  },
  {
    id: "notif-2",
    type: "reminder",
    title: "Lunch Pre-Order Cutoff Soon",
    message:
      "Today's lunch pre-order closes soon. Pre-ordering saves campus kitchen overproduction.",
    sentAt: "18 mins ago",
    read: false,
  },
];

interface StudentStoreContextValue {
  user: StudentUser;
  menus: MealMenu[];
  menuItems: MenuItem[];
  pickupSlots: PickupSlot[];
  bookings: Booking[];
  feedbackList: FeedbackEntry[];
  notifications: AppNotification[];
  selectedItem: MenuItem | null;
  loadingData: boolean;
  isLiveBackend: boolean;
  setSelectedItem: (item: MenuItem | null) => void;
  refreshLiveData: () => Promise<void>;
  placeBooking: (params: {
    item: MenuItem;
    portion: PortionSize;
    quantity: number;
    slot: PickupSlot;
    choiceNotes?: string;
  }) => Promise<Booking>;
  cancelBooking: (bookingId: string) => Promise<void>;
  fetchBookingToken: (bookingId: string) => Promise<BookingTokenDetail | null>;
  advanceBookingStatus: (bookingId: string) => void;
  submitFeedback: (params: {
    bookingId: string;
    rating: number;
    portionFit: "Just Right" | "Too Large" | "Too Small";
    comment: string;
  }) => void;
  markAllNotificationsRead: () => void;
  switchUserRole: (role: UserRole) => void;
}

const StudentStoreContext = createContext<StudentStoreContextValue | null>(null);

const PORTION_MULTIPLIER: Record<PortionSize, number> = {
  Half: 0.75,
  Regular: 1,
  Large: 1.3,
};

export function getPortionPrice(basePrice: number, portion: PortionSize): number {
  return Math.round(basePrice * PORTION_MULTIPLIER[portion]);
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
    status: b.status,
    tokenCode: b.token_code,
    issuedAt: formatTimeShort(b.issued_at),
    redeemedAt: b.redeemed_at ? formatTimeShort(b.redeemed_at) : undefined,
    pickupSlotLabel: b.pickup_slot_label,
    counter: b.counter,
    rackSlot: b.rack_slot,
    queuePosition: b.queue_position ?? undefined,
    estWaitMins: b.est_wait_mins ?? undefined,
    cutoffAt: formatTimeShort(b.cutoff_at),
    canCancel: b.can_cancel,
    feedbackSubmitted: false,
  };
}

export function StudentStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: authUser, isAuthenticated } = useAuth();
  const [fallbackUser, setFallbackUser] = useState<StudentUser>(INITIAL_USER);
  const [menus, setMenus] = useState<MealMenu[]>(MEAL_MENUS);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(MENU_ITEMS);
  const [pickupSlots, setPickupSlots] = useState<PickupSlot[]>(PICKUP_SLOTS);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [feedbackList, setFeedbackList] =
    useState<FeedbackEntry[]>(INITIAL_FEEDBACK);
  const [notifications, setNotifications] = useState<AppNotification[]>(
    INITIAL_NOTIFICATIONS
  );
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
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

  const refreshLiveData = useCallback(async () => {
    if (!isAuthenticated) {
      setIsLiveBackend(false);
      return;
    }

    setLoadingData(true);
    try {
      const [apiMenus, apiBookings] = await Promise.all([
        apiFetch<ApiMenuSummary[]>("/api/v1/menus"),
        apiFetch<ApiBookingOut[]>("/api/v1/bookings"),
      ]);

      const mappedMenus: MealMenu[] = apiMenus.map((m) => ({
        id: m.id,
        date: m.menu_date,
        dateLabel: formatDateLabel(m.menu_date),
        mealType: m.meal_type,
        title: m.title,
        openTime: formatTimeShort(m.pre_order_open_at),
        closeTime: formatTimeShort(m.pre_order_close_at),
        cutoffRemaining: m.cutoff_remaining,
        status: m.window_status,
      }));

      const mappedItems: MenuItem[] = apiMenus.flatMap((m) =>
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
          portions: it.portions,
          cardBg: it.card_bg || "#C9D89D",
          artwork: safeArtwork(it.artwork),
        }))
      );

      const mappedSlots: PickupSlot[] = apiMenus.flatMap((m) =>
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
      );

      setMenus(mappedMenus);
      setMenuItems(mappedItems);
      setPickupSlots(mappedSlots);
      setBookings(apiBookings.map(mapApiBooking));
      setIsLiveBackend(true);
    } catch {
      setIsLiveBackend(false);
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      return () => {
        active = false;
      };
    }

    Promise.all([
      apiFetch<ApiMenuSummary[]>("/api/v1/menus"),
      apiFetch<ApiBookingOut[]>("/api/v1/bookings"),
    ])
      .then(([apiMenus, apiBookings]) => {
        if (!active) return;
        setMenus(
          apiMenus.map((m) => ({
            id: m.id,
            date: m.menu_date,
            dateLabel: formatDateLabel(m.menu_date),
            mealType: m.meal_type,
            title: m.title,
            openTime: formatTimeShort(m.pre_order_open_at),
            closeTime: formatTimeShort(m.pre_order_close_at),
            cutoffRemaining: m.cutoff_remaining,
            status: m.window_status,
          }))
        );
        setMenuItems(
          apiMenus.flatMap((m) =>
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
              portions: it.portions,
              cardBg: it.card_bg || "#C9D89D",
              artwork: safeArtwork(it.artwork),
            }))
          )
        );
        setPickupSlots(
          apiMenus.flatMap((m) =>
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
          )
        );
        setBookings(apiBookings.map(mapApiBooking));
        setIsLiveBackend(true);
      })
      .catch(() => {
        if (active) setIsLiveBackend(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const placeBooking: StudentStoreContextValue["placeBooking"] = async ({
    item,
    portion,
    quantity,
    slot,
    choiceNotes = "",
  }) => {
    if (isAuthenticated && isLiveBackend) {
      const createdApi = await apiFetch<ApiBookingOut>("/api/v1/bookings", {
        method: "POST",
        body: JSON.stringify({
          menu_id: item.menuId,
          meal_item_id: item.id,
          pickup_slot_id: slot.id,
          portion,
          quantity,
          choice_notes: choiceNotes,
        }),
      });
      const mapped = mapApiBooking(createdApi);
      setBookings((prev) => [mapped, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          type: "waste_impact",
          title: `Token ${mapped.tokenCode} Issued`,
          message: `${quantity}x ${item.name} (${portion}) reserved for ${slot.label} at ${slot.counter}.`,
          sentAt: "Just now",
          read: false,
        },
        ...prev,
      ]);
      void refreshLiveData();
      return mapped;
    }

    // Preview fallback when backend is not connected
    const unitPrice = getPortionPrice(item.price, portion);
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const prefix =
      item.mealPeriod === "lunch"
        ? "LCH"
        : item.mealPeriod === "snacks"
        ? "SNK"
        : item.mealPeriod === "dinner"
        ? "DNR"
        : "BRK";
    const menu = menus.find((m) => m.id === item.menuId) ?? menus[0];

    const newBooking: Booking = {
      id: `bk-${Date.now().toString().slice(-4)}`,
      menuId: item.menuId,
      menuTitle: menu?.title ?? "Campus Meal",
      mealType: item.mealPeriod,
      dateLabel: "Today",
      itemId: item.id,
      itemName: item.name,
      artwork: item.artwork,
      portion,
      quantity,
      totalPrice: unitPrice * quantity,
      status: "ordered",
      tokenCode: `FWR-${prefix}-${randomCode}`,
      issuedAt: "Just now",
      pickupSlotLabel: slot.label,
      counter: slot.counter,
      rackSlot: "Unassigned",
      queuePosition: 5,
      estWaitMins: 4,
      cutoffAt: menu?.closeTime ?? "11:15 AM",
      canCancel: true,
      feedbackSubmitted: false,
    };

    setBookings((prev) => [newBooking, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        type: "waste_impact",
        title: `Token ${newBooking.tokenCode} Issued`,
        message: `${quantity}x ${item.name} (${portion}) reserved for ${slot.label} at ${slot.counter}.`,
        sentAt: "Just now",
        read: false,
      },
      ...prev,
    ]);
    return newBooking;
  };

  const cancelBooking = async (bookingId: string) => {
    if (isAuthenticated && isLiveBackend) {
      const updated = await apiFetch<ApiBookingOut>(
        `/api/v1/bookings/${bookingId}/cancel`,
        { method: "PATCH" }
      );
      const mapped = mapApiBooking(updated);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? mapped : b))
      );
      void refreshLiveData();
      return;
    }

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, status: "cancelled", canCancel: false } : b
      )
    );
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
          queuePosition:
            nextStatus === "ready" ? 1 : nextStatus === "preparing" ? 3 : 0,
          estWaitMins:
            nextStatus === "ready" ? 1 : nextStatus === "preparing" ? 3 : 0,
        };
      })
    );
  };

  const submitFeedback: StudentStoreContextValue["submitFeedback"] = ({
    bookingId,
    rating,
    portionFit,
    comment,
  }) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return;

    setFeedbackList((prev) => [
      {
        id: `fb-${Date.now()}`,
        bookingId,
        itemName: booking.itemName,
        rating,
        portionFit,
        comment,
        createdAt: "Just now",
      },
      ...prev,
    ]);

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, feedbackSubmitted: true } : b
      )
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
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
        feedbackList,
        notifications,
        selectedItem,
        loadingData,
        isLiveBackend,
        setSelectedItem,
        refreshLiveData,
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
