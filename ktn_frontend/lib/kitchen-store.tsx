"use client";

import React, { createContext, useContext, useState } from "react";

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
  pickupSlot: string;
  counter: string;
  status: TokenStatus;
  issuedAt: string;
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
  capacity: number;
  booked: number;
}

export interface ManagedMenu {
  id: string;
  date: string;
  mealType: MealPeriod;
  title: string;
  openTime: string;
  closeTime: string;
  status: "open" | "closing_soon" | "closed";
  itemsCount: number;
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

const INITIAL_PRODUCTION: ProductionItem[] = [
  {
    id: "prod-thali",
    menuId: "menu-lunch",
    mealPeriod: "lunch",
    name: "Garden Grain Thali",
    unit: "plates",
    price: 95,
    preorderHalf: 24,
    preorderRegular: 82,
    preorderLarge: 34,
    plannedQty: 170,
    actualPreparedQty: 165,
    servedPreorder: 112,
    servedCounter: 24,
    wastedQty: 3,
    redistributedQty: 0,
    cardBg: "#C9D89D",
  },
  {
    id: "prod-paneer",
    menuId: "menu-lunch",
    mealPeriod: "lunch",
    name: "Herb Paneer Wrap",
    unit: "wraps",
    price: 80,
    preorderHalf: 18,
    preorderRegular: 64,
    preorderLarge: 22,
    plannedQty: 125,
    actualPreparedQty: 125,
    servedPreorder: 86,
    servedCounter: 19,
    wastedQty: 2,
    redistributedQty: 0,
    cardBg: "#E7C8BA",
  },
  {
    id: "prod-khichdi",
    menuId: "menu-lunch",
    mealPeriod: "lunch",
    name: "Millet Moong Khichdi",
    unit: "bowls",
    price: 75,
    preorderHalf: 22,
    preorderRegular: 48,
    preorderLarge: 14,
    plannedQty: 100,
    actualPreparedQty: 96,
    servedPreorder: 68,
    servedCounter: 11,
    wastedQty: 1,
    redistributedQty: 4,
    cardBg: "#EADFC8",
  },
  {
    id: "prod-cappu",
    menuId: "menu-snacks",
    mealPeriod: "snacks",
    name: "Oat Cappuccino",
    unit: "cups",
    price: 60,
    preorderHalf: 14,
    preorderRegular: 52,
    preorderLarge: 16,
    plannedQty: 95,
    actualPreparedQty: 90,
    servedPreorder: 61,
    servedCounter: 14,
    wastedQty: 0,
    redistributedQty: 0,
    cardBg: "#E7C8BA",
  },
  {
    id: "prod-matcha",
    menuId: "menu-snacks",
    mealPeriod: "snacks",
    name: "Iced Matcha Latte",
    unit: "cups",
    price: 70,
    preorderHalf: 8,
    preorderRegular: 41,
    preorderLarge: 19,
    plannedQty: 80,
    actualPreparedQty: 78,
    servedPreorder: 52,
    servedCounter: 10,
    wastedQty: 1,
    redistributedQty: 0,
    cardBg: "#E9F4A3",
  },
  {
    id: "prod-parfait",
    menuId: "menu-snacks",
    mealPeriod: "snacks",
    name: "Granola Berry Parfait",
    unit: "cups",
    price: 65,
    preorderHalf: 19,
    preorderRegular: 28,
    preorderLarge: 0,
    plannedQty: 55,
    actualPreparedQty: 55,
    servedPreorder: 34,
    servedCounter: 6,
    wastedQty: 2,
    redistributedQty: 3,
    cardBg: "#CFE1CE",
  },
];

const INITIAL_TOKENS: KitchenTokenOrder[] = [
  {
    id: "tok-1",
    tokenCode: "FWR-LCH-4829",
    customerName: "Emma Clarke",
    customerRole: "student",
    institutionalId: "STU-2026-0418",
    itemName: "Garden Grain Thali",
    portion: "Regular",
    quantity: 1,
    pickupSlot: "12:30 – 12:45 PM",
    counter: "Counter A",
    status: "ready",
    issuedAt: "09:42 AM",
  },
  {
    id: "tok-2",
    tokenCode: "FWR-LCH-5120",
    customerName: "Dr. Aria Menon",
    customerRole: "faculty",
    institutionalId: "FAC-2026-0112",
    itemName: "Herb Paneer Wrap",
    portion: "Half",
    quantity: 1,
    pickupSlot: "12:30 – 12:45 PM",
    counter: "Counter A",
    status: "preparing",
    issuedAt: "10:05 AM",
  },
  {
    id: "tok-3",
    tokenCode: "FWR-LCH-3904",
    customerName: "Rohan Verma",
    customerRole: "student",
    institutionalId: "STU-2026-0921",
    itemName: "Garden Grain Thali",
    portion: "Large",
    quantity: 2,
    pickupSlot: "12:15 – 12:30 PM",
    counter: "Counter A",
    status: "ordered",
    issuedAt: "10:19 AM",
  },
  {
    id: "tok-4",
    tokenCode: "FWR-LCH-6612",
    customerName: "Meera Nair",
    customerRole: "student",
    institutionalId: "STU-2026-0519",
    itemName: "Millet Moong Khichdi",
    portion: "Regular",
    quantity: 1,
    pickupSlot: "12:15 – 12:30 PM",
    counter: "Counter B",
    status: "collected",
    issuedAt: "09:15 AM",
  },
  {
    id: "tok-5",
    tokenCode: "FWR-LCH-2190",
    customerName: "Kabir Shah",
    customerRole: "student",
    institutionalId: "STU-2026-0774",
    itemName: "Herb Paneer Wrap",
    portion: "Regular",
    quantity: 1,
    pickupSlot: "12:15 – 12:30 PM",
    counter: "Counter B",
    status: "no-show",
    issuedAt: "08:50 AM",
  },
];

const INITIAL_COUNTER_ORDERS: CounterOrder[] = [
  {
    id: "cnt-1",
    orderNumber: "CNT-804",
    items: [
      { itemId: "prod-thali", name: "Garden Grain Thali", quantity: 1, price: 95 },
      { itemId: "prod-cappu", name: "Oat Cappuccino", quantity: 1, price: 60 },
    ],
    totalAmount: 155,
    status: "preparing",
    createdAt: "12:24 PM",
    createdBy: "Chef Marco",
  },
  {
    id: "cnt-2",
    orderNumber: "CNT-803",
    items: [
      { itemId: "prod-paneer", name: "Herb Paneer Wrap", quantity: 2, price: 80 },
    ],
    totalAmount: 160,
    status: "ready",
    createdAt: "12:18 PM",
    createdBy: "Chef Marco",
  },
  {
    id: "cnt-3",
    orderNumber: "CNT-802",
    items: [
      { itemId: "prod-khichdi", name: "Millet Moong Khichdi", quantity: 1, price: 75 },
    ],
    totalAmount: 75,
    status: "collected",
    createdAt: "12:09 PM",
    createdBy: "Counter POS 1",
  },
];

const INITIAL_WASTE: WasteRecord[] = [
  {
    id: "wst-1",
    itemId: "prod-thali",
    itemName: "Garden Grain Thali",
    mealPeriod: "lunch",
    quantity: 3,
    unit: "plates",
    reason: "customer_leftovers",
    recordedBy: "Chef Marco",
    recordedAt: "12:20 PM",
  },
  {
    id: "wst-2",
    itemId: "prod-paneer",
    itemName: "Herb Paneer Wrap",
    mealPeriod: "lunch",
    quantity: 2,
    unit: "wraps",
    reason: "damaged",
    recordedBy: "Chef Marco",
    recordedAt: "11:45 AM",
  },
  {
    id: "wst-3",
    itemId: "prod-parfait",
    itemName: "Granola Berry Parfait",
    mealPeriod: "snacks",
    quantity: 2,
    unit: "cups",
    reason: "spoilage",
    recordedBy: "Prep Desk",
    recordedAt: "10:15 AM",
  },
];

const INITIAL_REDISTRIBUTION: RedistributionRecord[] = [
  {
    id: "red-1",
    itemId: "prod-khichdi",
    itemName: "Millet Moong Khichdi",
    quantity: 4,
    unit: "bowls",
    destination: "Campus Evening Hostel Kitchen",
    recordedBy: "Admin Priya",
    recordedAt: "Yesterday, 03:10 PM",
  },
  {
    id: "red-2",
    itemId: "prod-parfait",
    itemName: "Granola Berry Parfait",
    quantity: 3,
    unit: "cups",
    destination: "Community Fridge North Wing",
    recordedBy: "Chef Marco",
    recordedAt: "Yesterday, 05:40 PM",
  },
];

const INITIAL_MENUS: ManagedMenu[] = [
  {
    id: "menu-breakfast",
    date: "2026-11-29",
    mealType: "breakfast",
    title: "Morning Kitchen",
    openTime: "06:30 AM",
    closeTime: "08:45 AM",
    status: "closed",
    itemsCount: 4,
    slots: [
      { id: "s-b1", label: "08:00 – 08:20 AM", capacity: 60, booked: 54 },
      { id: "s-b2", label: "08:20 – 08:40 AM", capacity: 60, booked: 48 },
    ],
  },
  {
    id: "menu-lunch",
    date: "2026-11-29",
    mealType: "lunch",
    title: "Midday Harvest Lunch",
    openTime: "08:00 AM",
    closeTime: "11:15 AM",
    status: "closing_soon",
    itemsCount: 3,
    slots: [
      { id: "s-l1", label: "12:15 – 12:30 PM", capacity: 60, booked: 48 },
      { id: "s-l2", label: "12:30 – 12:45 PM", capacity: 60, booked: 53 },
      { id: "s-l3", label: "12:45 – 01:00 PM", capacity: 60, booked: 31 },
    ],
  },
  {
    id: "menu-snacks",
    date: "2026-11-29",
    mealType: "snacks",
    title: "Campus Brew & Bites",
    openTime: "11:00 AM",
    closeTime: "03:30 PM",
    status: "open",
    itemsCount: 3,
    slots: [
      { id: "s-s1", label: "04:00 – 04:20 PM", capacity: 50, booked: 22 },
      { id: "s-s2", label: "04:20 – 04:40 PM", capacity: 50, booked: 18 },
    ],
  },
  {
    id: "menu-dinner",
    date: "2026-11-29",
    mealType: "dinner",
    title: "Evening Comfort Bowl",
    openTime: "02:00 PM",
    closeTime: "06:30 PM",
    status: "open",
    itemsCount: 2,
    slots: [
      { id: "s-d1", label: "07:30 – 07:50 PM", capacity: 55, booked: 26 },
    ],
  },
];

const INITIAL_FEEDBACK: KitchenFeedbackItem[] = [
  {
    id: "kfb-1",
    itemName: "Garden Grain Thali",
    userName: "Emma Clarke",
    userRole: "student",
    rating: 5,
    portionFit: "Just Right",
    comment: "Half & Regular options are super accurate. Zero rice left on tray.",
    createdAt: "25 mins ago",
  },
  {
    id: "kfb-2",
    itemName: "Herb Paneer Wrap",
    userName: "Dr. Aria Menon",
    userRole: "faculty",
    rating: 4,
    portionFit: "Too Large",
    comment: "Great flavor, though Large feels slightly heavy for midday.",
    createdAt: "1 hour ago",
  },
  {
    id: "kfb-3",
    itemName: "Oat Cappuccino",
    userName: "Rohan Verma",
    userRole: "student",
    rating: 5,
    portionFit: "Just Right",
    comment: "Counter pickup with QR took under 15 seconds.",
    createdAt: "Yesterday",
  },
];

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
  updateProduction: (
    itemId: string,
    plannedQty: number,
    actualPreparedQty: number
  ) => void;
  updateTokenStatus: (tokenId: string, status: TokenStatus) => void;
  createCounterOrder: (
    cart: { itemId: string; quantity: number }[]
  ) => CounterOrder | null;
  advanceCounterOrder: (orderId: string) => void;
  recordWaste: (params: {
    itemId: string;
    quantity: number;
    reason: WasteReason;
  }) => { ok: boolean; error?: string };
  recordRedistribution: (params: {
    itemId: string;
    quantity: number;
    destination: string;
  }) => { ok: boolean; error?: string };
  toggleMenuStatus: (menuId: string) => void;
  addMenu: (params: {
    title: string;
    mealType: MealPeriod;
    openTime: string;
    closeTime: string;
  }) => void;
}

const KitchenStoreContext = createContext<KitchenStoreContextValue | null>(null);

export function KitchenStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [staffRole, setStaffRoleState] = useState<StaffRole>("kitchen");
  const [production, setProduction] =
    useState<ProductionItem[]>(INITIAL_PRODUCTION);
  const [tokens, setTokens] = useState<KitchenTokenOrder[]>(INITIAL_TOKENS);
  const [counterOrders, setCounterOrders] = useState<CounterOrder[]>(
    INITIAL_COUNTER_ORDERS
  );
  const [wasteRecords, setWasteRecords] =
    useState<WasteRecord[]>(INITIAL_WASTE);
  const [redistributionRecords, setRedistributionRecords] = useState<
    RedistributionRecord[]
  >(INITIAL_REDISTRIBUTION);
  const [menus, setMenus] = useState<ManagedMenu[]>(INITIAL_MENUS);
  const [feedback] = useState<KitchenFeedbackItem[]>(INITIAL_FEEDBACK);

  const staffName =
    staffRole === "admin" ? "Priya Kapoor (Admin)" : "Chef Marco Rossi";

  const setStaffRole = (role: StaffRole) => {
    setStaffRoleState(role);
  };

  const updateProduction = (
    itemId: string,
    plannedQty: number,
    actualPreparedQty: number
  ) => {
    setProduction((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              plannedQty: Math.max(0, plannedQty),
              actualPreparedQty: Math.max(0, actualPreparedQty),
            }
          : item
      )
    );
  };

  const updateTokenStatus = (tokenId: string, status: TokenStatus) => {
    const target = tokens.find((t) => t.id === tokenId);
    if (!target) return;

    setTokens((prev) =>
      prev.map((t) => (t.id === tokenId ? { ...t, status } : t))
    );

    if (status === "collected" && target.status !== "collected") {
      setProduction((prev) =>
        prev.map((p) =>
          p.name === target.itemName
            ? { ...p, servedPreorder: p.servedPreorder + target.quantity }
            : p
        )
      );
    }
  };

  const createCounterOrder: KitchenStoreContextValue["createCounterOrder"] = (
    cart
  ) => {
    if (cart.length === 0) return null;

    // Check remaining availability
    for (const line of cart) {
      const prod = production.find((p) => p.id === line.itemId);
      if (!prod || getRemainingQty(prod) < line.quantity) {
        return null;
      }
    }

    const items = cart.map((line) => {
      const prod = production.find((p) => p.id === line.itemId)!;
      return {
        itemId: prod.id,
        name: prod.name,
        quantity: line.quantity,
        price: prod.price,
      };
    });

    const totalAmount = items.reduce(
      (sum, it) => sum + it.price * it.quantity,
      0
    );

    const newOrder: CounterOrder = {
      id: `cnt-${Date.now()}`,
      orderNumber: `CNT-${Math.floor(805 + Math.random() * 190)}`,
      items,
      totalAmount,
      status: "preparing",
      createdAt: "Just now",
      createdBy: staffName,
    };

    setCounterOrders((prev) => [newOrder, ...prev]);
    setProduction((prev) =>
      prev.map((p) => {
        const ordered = cart.find((c) => c.itemId === p.id);
        return ordered
          ? { ...p, servedCounter: p.servedCounter + ordered.quantity }
          : p;
      })
    );

    return newOrder;
  };

  const advanceCounterOrder = (orderId: string) => {
    setCounterOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        if (o.status === "preparing") return { ...o, status: "ready" };
        if (o.status === "ready") return { ...o, status: "collected" };
        return o;
      })
    );
  };

  const recordWaste: KitchenStoreContextValue["recordWaste"] = ({
    itemId,
    quantity,
    reason,
  }) => {
    const prod = production.find((p) => p.id === itemId);
    if (!prod) return { ok: false, error: "Item not found" };
    const remaining = getRemainingQty(prod);
    if (quantity <= 0) {
      return { ok: false, error: "Quantity must be greater than zero." };
    }
    if (quantity > remaining) {
      return {
        ok: false,
        error: `Cannot exceed remaining stock (${remaining} ${prod.unit}).`,
      };
    }

    setProduction((prev) =>
      prev.map((p) =>
        p.id === itemId ? { ...p, wastedQty: p.wastedQty + quantity } : p
      )
    );
    setWasteRecords((prev) => [
      {
        id: `wst-${Date.now()}`,
        itemId: prod.id,
        itemName: prod.name,
        mealPeriod: prod.mealPeriod,
        quantity,
        unit: prod.unit,
        reason,
        recordedBy: staffName,
        recordedAt: "Just now",
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const recordRedistribution: KitchenStoreContextValue["recordRedistribution"] =
    ({ itemId, quantity, destination }) => {
      const prod = production.find((p) => p.id === itemId);
      if (!prod) return { ok: false, error: "Item not found" };
      const remaining = getRemainingQty(prod);
      if (quantity <= 0) {
        return { ok: false, error: "Quantity must be greater than zero." };
      }
      if (quantity > remaining) {
        return {
          ok: false,
          error: `Redistributed + wasted cannot exceed remaining (${remaining} ${prod.unit}).`,
        };
      }

      setProduction((prev) =>
        prev.map((p) =>
          p.id === itemId
            ? { ...p, redistributedQty: p.redistributedQty + quantity }
            : p
        )
      );
      setRedistributionRecords((prev) => [
        {
          id: `red-${Date.now()}`,
          itemId: prod.id,
          itemName: prod.name,
          quantity,
          unit: prod.unit,
          destination,
          recordedBy: staffName,
          recordedAt: "Just now",
        },
        ...prev,
      ]);
      return { ok: true };
    };

  const toggleMenuStatus = (menuId: string) => {
    setMenus((prev) =>
      prev.map((m) => {
        if (m.id !== menuId) return m;
        const nextStatus =
          m.status === "open"
            ? "closing_soon"
            : m.status === "closing_soon"
            ? "closed"
            : "open";
        return { ...m, status: nextStatus };
      })
    );
  };

  const addMenu: KitchenStoreContextValue["addMenu"] = ({
    title,
    mealType,
    openTime,
    closeTime,
  }) => {
    setMenus((prev) => [
      {
        id: `menu-${Date.now()}`,
        date: "2026-11-30",
        mealType,
        title,
        openTime,
        closeTime,
        status: "open",
        itemsCount: 3,
        slots: [
          {
            id: `slot-${Date.now()}`,
            label: "12:15 – 12:45 PM",
            capacity: 60,
            booked: 0,
          },
        ],
      },
      ...prev,
    ]);
  };

  return (
    <KitchenStoreContext.Provider
      value={{
        staffRole,
        staffName,
        setStaffRole,
        production,
        tokens,
        counterOrders,
        wasteRecords,
        redistributionRecords,
        menus,
        feedback,
        updateProduction,
        updateTokenStatus,
        createCounterOrder,
        advanceCounterOrder,
        recordWaste,
        recordRedistribution,
        toggleMenuStatus,
        addMenu,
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
