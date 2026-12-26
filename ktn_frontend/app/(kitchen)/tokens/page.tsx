"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  Search,
  UserX,
  Wallet,
  X,
} from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import {
  type QrVerifyResult,
  type TokenStatus,
  useKitchenStore,
} from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

const STATUS_FILTERS: (TokenStatus | "all")[] = [
  "all",
  "ordered",
  "preparing",
  "ready",
  "collected",
  "no-show",
];

export default function TokensQueuePage() {
  const {
    tokens,
    updateTokenStatus,
    assignTokenRack,
    verifyAndRedeemQr,
  } = useKitchenStore();
  const toast = useToast();

  const scannerRegionId = "qr-reader";
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TokenStatus | "all">("all");
  const [manualCode, setManualCode] = useState("");
  const [rackDrafts, setRackDrafts] = useState<Record<string, string>>({});
  const [verified, setVerified] = useState<QrVerifyResult | null>(null);
  const [scannedPayload, setScannedPayload] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const verifyPayload = React.useCallback(
    async (rawPayload: string) => {
      const payload = rawPayload.trim();
      if (!payload) {
        toast.info("Enter a token code or scan a pickup QR first.", "No Code");
        return;
      }
      setVerifying(true);
      const preview = await verifyAndRedeemQr(payload, { previewOnly: true });
      if (!preview) {
        setVerifying(false);
        return;
      }

      if (preview.payment_status === "paid") {
        const redeemed = await verifyAndRedeemQr(payload, {
          previewOnly: false,
          confirmPayment: true,
        });
        setVerifying(false);
        if (redeemed) {
          setVerified(redeemed);
          setScannedPayload("");
          setManualCode("");
          toast.success(
            `Pre-paid order redeemed (${redeemed.token_code}) for ${redeemed.student_name}.`,
            "Pickup Collected"
          );
        }
        return;
      }

      setVerifying(false);
      setVerified(preview);
      setScannedPayload(payload);
      setManualCode("");
      toast.info(
        `Collect ₹${preview.total_price} at counter for ${preview.item_name} before handing over.`,
        "Counter Payment Due"
      );
    },
    [toast, verifyAndRedeemQr]
  );

  const confirmCounterCollection = async () => {
    if (!verified) return;
    setVerifying(true);
    const redeemed = await verifyAndRedeemQr(
      scannedPayload || verified.token_code,
      { previewOnly: false, confirmPayment: true }
    );
    setVerifying(false);
    if (redeemed) {
      setVerified(redeemed);
      setScannedPayload("");
      toast.success(
        `₹${redeemed.total_price} received & ${redeemed.token_code} handed over.`,
        "Paid & Collected"
      );
    }
  };

  useEffect(() => {
    let disposed = false;
    let started = false;
    let stopRequested = false;
    let decoded = false;
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;

    if (!scanning) return;

    void (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (disposed) return;

      scanner = new Html5Qrcode(scannerRegionId);
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            if (decoded) return;
            decoded = true;
            setScanning(false);
            void verifyPayload(decodedText);
          },
          () => undefined
        );
        started = true;

        if (disposed && !stopRequested) {
          stopRequested = true;
          await scanner.stop();
          scanner.clear();
        }
      } catch (err) {
        if (!disposed) {
          toast.error(
            typeof err === "string" ? err : "Camera could not be started.",
            "Scanner Unavailable"
          );
          setScanning(false);
        }
      }
    })();

    return () => {
      disposed = true;
      if (scanner && started && !stopRequested) {
        stopRequested = true;
        void scanner.stop().then(() => scanner?.clear()).catch(() => undefined);
      }
    };
  }, [scanning, toast, verifyPayload]);

  const handleAssignRack = async (bookingId: string, fallbackRack: string) => {
    const targetRack = (rackDrafts[bookingId] ?? fallbackRack).trim();
    if (!targetRack) {
      toast.info("Enter a rack or shelf label (e.g. Rack B - Shelf 2).", "Rack Required");
      return;
    }
    setBusyId(bookingId);
    const ok = await assignTokenRack(bookingId, targetRack);
    setBusyId(null);
    if (ok) {
      toast.success(`Order placed on ${targetRack}.`, "Rack Assigned");
    }
  };

  const handleStatusChange = async (tokenId: string, nextStatus: TokenStatus) => {
    setBusyId(tokenId);
    await updateTokenStatus(tokenId, nextStatus);
    setBusyId(null);
    const labelMap: Record<TokenStatus, string> = {
      ordered: "Ordered",
      preparing: "Preparing",
      ready: "Ready for Pickup",
      collected: "Collected",
      "no-show": "No-Show",
    };
    toast.success(`Token updated to ${labelMap[nextStatus]}.`, "Token Updated");
  };

  const counts = useMemo(() => {
    const map: Record<TokenStatus | "all", number> = {
      all: tokens.length,
      ordered: 0,
      preparing: 0,
      ready: 0,
      collected: 0,
      "no-show": 0,
    };
    for (const tok of tokens) {
      map[tok.status] = (map[tok.status] ?? 0) + 1;
    }
    return map;
  }, [tokens]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tokens.filter((t) => {
      const matchStatus = statusFilter === "all" || t.status === statusFilter;
      const matchSearch =
        q === "" ||
        t.tokenCode.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.institutionalId.toLowerCase().includes(q) ||
        t.itemName.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [tokens, query, statusFilter]);

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
              <QrCode className="w-3.5 h-3.5" />
              Token Verification &amp; Rack Pickup Queue
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
              Scan, Pack &amp; Redeem Pickup
            </h2>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-[#1C1814] border border-[#F97316]/25 px-4 h-12 w-full lg:w-96">
            <Search className="w-4 h-4 text-[#F97316]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search token, student name, ID, or dish..."
              className="flex-1 bg-transparent text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Live QR Scanner & Verification Card */}
          <div className="xl:col-span-4 space-y-4">
            <div className="rounded-[2rem] bg-[#1C1814] border border-[#F97316]/20 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                    Instant Pickup Check-In
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                    QR &amp; Token Scanner
                  </h3>
                </div>
                <span className="w-10 h-10 rounded-full bg-[#29221B] text-[#FDE68A] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </span>
              </div>

              <button
                type="button"
                onClick={() => setScanning((value) => !value)}
                className="w-full h-12 rounded-full bg-[#F97316] text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] transition-colors cursor-pointer"
              >
                {scanning ? "Stop Camera Scanner" : "Start Camera Scanner"}
              </button>

              {scanning && (
                <div
                  id={scannerRegionId}
                  className="overflow-hidden rounded-2xl bg-black border border-[#F97316]/30"
                />
              )}

              <div className="flex gap-2">
                <div className="flex-1 flex items-center gap-2 rounded-full bg-[#120F0D] border border-[#F97316]/25 px-4">
                  <QrCode className="w-4 h-4 text-[#F97316] shrink-0" />
                  <input
                    value={manualCode}
                    onChange={(event) => setManualCode(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void verifyPayload(manualCode);
                    }}
                    placeholder="FWR-LCH-4829 or VERDANT:..."
                    className="h-12 w-full bg-transparent text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void verifyPayload(manualCode)}
                  className="h-12 px-5 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {verifying ? "..." : "Verify"}
                </button>
              </div>
            </div>

            {verified && (
              <div className="rounded-[2rem] bg-[#FDE68A] text-[#0F0D0B] p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider">
                    {verified.payment_status === "paid" ? (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Paid • Pickup Collected
                      </>
                    ) : (
                      <>
                        <Wallet className="w-5 h-5" />
                        Pay at Counter • Due ₹{verified.total_price}
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVerified(null);
                      setScannedPayload("");
                    }}
                    aria-label="Dismiss verified card"
                    className="w-7 h-7 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                    Student / Faculty
                  </p>
                  <p className="font-display text-3xl font-bold leading-tight">
                    {verified.student_name}
                  </p>
                  <p className="text-sm font-bold capitalize">
                    {verified.institutional_id} • {verified.role} • {verified.token_code}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/75 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                      Rack / Shelf Box
                    </p>
                    <p className="font-display text-2xl font-bold mt-0.5">
                      {verified.rack_slot}
                    </p>
                    <p className="text-[11px] font-bold opacity-75 mt-1">
                      {verified.pickup_slot_label || verified.counter}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/75 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                      Dish, Portion &amp; Total
                    </p>
                    <p className="font-display text-xl font-bold leading-snug mt-0.5">
                      {verified.item_name}
                    </p>
                    <p className="text-xs font-bold">
                      {verified.portion} • Qty {verified.quantity} • ₹{verified.total_price}
                    </p>
                  </div>
                </div>

                {verified.choice_notes && (
                  <p className="text-xs font-semibold bg-white/60 rounded-xl px-3 py-2">
                    Notes: {verified.choice_notes}
                  </p>
                )}

                {verified.payment_status !== "paid" && (
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => void confirmCounterCollection()}
                    className="w-full h-12 rounded-full bg-[#0F0D0B] text-[#FDE68A] hover:bg-[#1D351E] font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shadow-lg"
                  >
                    <Wallet className="w-4 h-4" />
                    {verifying
                      ? "Recording Payment..."
                      : `Confirm ₹${verified.total_price} Paid & Hand Over`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right: Filterable Queue, Rack Assignment & Status Controls */}
          <div className="xl:col-span-8 space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`shrink-0 h-10 px-4 rounded-full text-xs font-bold capitalize transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    statusFilter === st
                      ? "bg-white text-[#0F0D0B]"
                      : "bg-[#1C1814] text-[#D6CFC7] hover:bg-[#29221B]"
                  }`}
                >
                  <span>{st}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      statusFilter === st
                        ? "bg-[#0F0D0B]/15 text-[#0F0D0B]"
                        : "bg-[#120F0D] text-[#F97316]"
                    }`}
                  >
                    {counts[st]}
                  </span>
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-[1.75rem] bg-[#1C1814] border border-[#F97316]/15 p-8 text-center">
                <p className="font-display text-2xl font-bold text-[#FAF6F0]">
                  No tokens match this filter
                </p>
                <p className="text-xs text-[#B8AFA6] mt-1">
                  Try switching status filters or clearing your search query.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtered.map((tok) => {
                  const pillColor =
                    tok.status === "ready"
                      ? "bg-[#FDE68A] text-[#0F0D0B]"
                      : tok.status === "collected"
                      ? "bg-[#F97316]/25 text-[#FDE68A]"
                      : tok.status === "no-show"
                      ? "bg-[#F43F5E]/20 text-[#FDA4AF]"
                      : "bg-[#29221B] text-[#FAF6F0]";

                  const isFinal =
                    tok.status === "collected" || tok.status === "no-show";
                  const draftRack =
                    rackDrafts[tok.id] ??
                    (tok.rackSlot && tok.rackSlot !== "Unassigned"
                      ? tok.rackSlot
                      : "");

                  return (
                    <div
                      key={tok.id}
                      className="rounded-[1.75rem] bg-[#1C1814] border border-[#F97316]/20 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-[#FDE68A]">
                            {tok.tokenCode}
                          </span>
                          <span
                            className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${pillColor}`}
                          >
                            {tok.status}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-display text-2xl font-bold text-[#FAF6F0] leading-tight">
                            {tok.customerName}
                          </h3>
                          <p className="text-xs text-[#B8AFA6] capitalize">
                            {tok.customerRole} • {tok.institutionalId}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-[#120F0D] p-3.5 space-y-1.5 text-xs">
                          <div className="flex justify-between gap-2">
                            <span className="text-[#B8AFA6]">Order</span>
                            <span className="font-bold text-[#FAF6F0] text-right">
                              {tok.quantity}x {tok.itemName} ({tok.portion})
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#B8AFA6]">Pickup Slot</span>
                            <span className="text-[#FDE68A] font-semibold inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {tok.pickupSlot} • {tok.counter}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#B8AFA6]">Rack / Shelf</span>
                            <span className="text-[#FDE68A] font-semibold">
                              {tok.rackSlot || "Unassigned"}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#B8AFA6]">Payment</span>
                            <span
                              className={`font-bold ${
                                tok.paymentStatus === "paid"
                                  ? "text-[#FDE68A]"
                                  : "text-[#F2C94C]"
                              }`}
                            >
                              {tok.paymentStatus === "paid"
                                ? `Paid • ₹${tok.totalPrice}`
                                : `Pay ₹${tok.totalPrice} at Counter`}
                            </span>
                          </div>
                        </div>

                        {!isFinal && (
                          <div className="flex gap-2">
                            <div className="flex-1 flex items-center gap-2 rounded-full bg-[#120F0D] border border-[#F97316]/20 px-3">
                              <MapPin className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                              <input
                                value={draftRack}
                                onChange={(e) =>
                                  setRackDrafts((prev) => ({
                                    ...prev,
                                    [tok.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    void handleAssignRack(
                                      tok.id,
                                      tok.rackSlot || "Rack A - Shelf 1"
                                    );
                                  }
                                }}
                                placeholder="Rack B - Shelf 3"
                                className="h-9 w-full bg-transparent text-xs text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={busyId === tok.id}
                              onClick={() =>
                                void handleAssignRack(
                                  tok.id,
                                  tok.rackSlot || "Rack A - Shelf 1"
                                )
                              }
                              className="h-9 px-3.5 rounded-full bg-[#29221B] hover:bg-[#F97316] text-[#FDE68A] hover:text-[#0F0D0B] font-bold text-xs transition-colors cursor-pointer shrink-0"
                            >
                              Assign Rack
                            </button>
                          </div>
                        )}
                      </div>

                      {!isFinal ? (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          {tok.status === "ordered" && (
                            <button
                              type="button"
                              disabled={busyId === tok.id}
                              onClick={() =>
                                void handleStatusChange(tok.id, "preparing")
                              }
                              className="col-span-2 h-10 rounded-full bg-[#29221B] hover:bg-[#F97316] text-[#FDE68A] hover:text-[#0F0D0B] font-bold text-xs cursor-pointer transition-colors"
                            >
                              Start Preparing
                            </button>
                          )}
                          {tok.status === "preparing" && (
                            <button
                              type="button"
                              disabled={busyId === tok.id}
                              onClick={() =>
                                void handleStatusChange(tok.id, "ready")
                              }
                              className="col-span-2 h-10 rounded-full bg-[#F97316] text-[#0F0D0B] font-bold text-xs hover:bg-[#FDE68A] cursor-pointer transition-colors"
                            >
                              Mark Ready for Pickup
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === tok.id}
                            onClick={() =>
                              void handleStatusChange(tok.id, "collected")
                            }
                            className="h-10 rounded-full bg-white text-[#0F0D0B] font-bold text-xs hover:bg-[#FDE68A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {tok.paymentStatus === "pending"
                              ? `Collect • ₹${tok.totalPrice}`
                              : "Collect"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === tok.id}
                            onClick={() =>
                              void handleStatusChange(tok.id, "no-show")
                            }
                            className="h-10 rounded-full bg-[#F43F5E]/15 text-[#FDA4AF] hover:bg-[#F43F5E]/25 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            No-Show
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs font-semibold text-[#B8AFA6] text-center py-2 rounded-full bg-[#120F0D]">
                          {tok.status === "collected"
                            ? "✓ Token Redeemed & Attendance Logged"
                            : "Marked as No-Show"}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </KitchenShell>
  );
}
