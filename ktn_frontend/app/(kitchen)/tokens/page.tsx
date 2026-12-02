"use client";

import React, { useEffect, useState } from "react";
import { Camera, CheckCircle2, MapPin, Search, XCircle } from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { apiFetch } from "@/lib/api/client";

// The API shape used by this page is kept separate from the older mock store
// so live QR redemption and rack assignment come directly from PostgreSQL.
interface ApiBooking {
  id: string;
  status: "ordered" | "preparing" | "ready" | "collected" | "cancelled";
  token_code: string;
  item_name: string;
  portion: "Half" | "Regular" | "Large";
  quantity: number;
  rack_slot: string;
  counter: string;
}

interface VerifyResult {
  booking_id: string;
  token_code: string;
  student_name: string;
  institutional_id: string;
  role: "student" | "faculty";
  item_name: string;
  portion: "Half" | "Regular" | "Large";
  quantity: number;
  choice_notes: string;
  counter: string;
  rack_slot: string;
  redeemed_at: string;
}

export default function TokensQueuePage() {
  const scannerRegionId = "qr-reader";
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [manualCode, setManualCode] = useState("");
  const [rackDrafts, setRackDrafts] = useState<Record<string, string>>({});
  const [verified, setVerified] = useState<VerifyResult | null>(null);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);

  // Reload active and collected bookings after a rack update or redemption.
  const refreshBookings = async () => {
    try {
      const rows = await apiFetch<ApiBooking[]>("/api/v1/bookings");
      setBookings(rows);
      setRackDrafts(Object.fromEntries(rows.map((booking) => [booking.id, booking.rack_slot])));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings");
    }
  };

  useEffect(() => {
    void refreshBookings();
  }, []);

  useEffect(() => {
    let disposed = false;
    let started = false;
    let stopRequested = false;
    let decoded = false;
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;

    if (!scanning) return;

    // html5-qrcode is dynamically imported because camera APIs are browser-only.
    void (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (disposed) return;

      scanner = new Html5Qrcode(scannerRegionId);
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 260, height: 260 } },
          (decodedText) => {
            // A camera may decode the same QR over several frames; only redeem once.
            if (decoded) return;
            decoded = true;
            setScanning(false);
            void verifyPayload(decodedText);
          },
          () => undefined
        );
        started = true;

        // The user may stop scanning while the camera is still initializing.
        if (disposed && !stopRequested) {
          stopRequested = true;
          await scanner.stop();
          scanner.clear();
        }
      } catch (err) {
        if (!disposed) {
          setError(typeof err === "string" ? err : "Camera could not be started");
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
  }, [scanning]);

  const verifyPayload = async (payload: string) => {
    setError("");
    setVerified(null);
    try {
      const result = await apiFetch<VerifyResult>(
        "/api/v1/bookings/verify-qr",
        { method: "POST", body: JSON.stringify({ qr_payload: payload }) }
      );
      setVerified(result);
      await refreshBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "QR verification failed");
    }
  };

  const assignRack = async (bookingId: string) => {
    setError("");
    try {
      await apiFetch<ApiBooking>(`/api/v1/bookings/${bookingId}/rack`, {
        method: "PATCH",
        body: JSON.stringify({ rack_slot: rackDrafts[bookingId] ?? "Unassigned" }),
      });
      await refreshBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not assign rack");
    }
  };

  const activeBookings = bookings.filter(
    (booking) => booking.status !== "cancelled" && booking.status !== "collected"
  );

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
            <Camera className="w-3.5 h-3.5" />
            Token Verification & Pickup Queue
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
            Scan & Redeem Pickup
          </h2>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 space-y-4">
            <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 space-y-4">
              <button
                type="button"
                onClick={() => setScanning((value) => !value)}
                className="w-full h-12 rounded-full bg-[#90A955] text-[#0D1B0E] font-bold text-sm hover:bg-[#E9F4A3]"
              >
                {scanning ? "Stop Camera" : "Start Camera Scanner"}
              </button>

              {scanning && (
                <div id={scannerRegionId} className="overflow-hidden rounded-2xl bg-black" />
              )}

              <div className="flex gap-2">
                <div className="flex-1 flex items-center gap-2 rounded-full bg-[#0D1B0E] border border-[#90A955]/25 px-4">
                  <Search className="w-4 h-4 text-[#90A955]" />
                  <input
                    value={manualCode}
                    onChange={(event) => setManualCode(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void verifyPayload(manualCode);
                    }}
                    placeholder="FWR-LCH-4829"
                    className="h-12 flex-1 bg-transparent text-sm text-white placeholder:text-[#5F7358] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void verifyPayload(manualCode)}
                  className="h-12 px-5 rounded-full bg-white text-[#132613] font-bold text-sm"
                >
                  Verify
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-[#E87A64]/15 border border-[#E87A64]/30 p-4 flex gap-3 text-sm text-[#F7B5A6]">
                <XCircle className="w-5 h-5 shrink-0" />
                {error}
              </div>
            )}

            {verified && (
              <div className="rounded-[2rem] bg-[#E9F4A3] text-[#132613] p-6 space-y-4 shadow-2xl">
                <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider">
                  <CheckCircle2 className="w-6 h-6" />
                  Pickup Collected
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-70">Student/Faculty Name</p>
                  <p className="font-display text-3xl font-bold leading-tight">{verified.student_name}</p>
                  <p className="text-sm font-bold">{verified.institutional_id} • {verified.role}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider opacity-70">Rack/Shelf Box</p>
                    <p className="font-display text-2xl font-bold">{verified.rack_slot}</p>
                  </div>
                  <div className="rounded-2xl bg-white/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider opacity-70">Dish + Portion + Qty</p>
                    <p className="font-display text-xl font-bold">{verified.item_name}</p>
                    <p className="text-sm font-bold">{verified.portion} • Qty {verified.quantity}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="xl:col-span-7 space-y-3">
            <h3 className="font-display text-2xl font-bold text-white">Active Packed Orders</h3>
            {activeBookings.map((booking) => (
              <div key={booking.id} className="rounded-3xl bg-[#162A17] border border-[#90A955]/20 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-bold text-[#E9F4A3]">{booking.token_code}</p>
                    <p className="font-display text-xl font-bold text-white">{booking.item_name}</p>
                    <p className="text-xs text-[#9CB092]">{booking.portion} • Qty {booking.quantity} • {booking.status}</p>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex items-center gap-2 rounded-full bg-[#0D1B0E] border border-[#90A955]/20 px-3">
                      <MapPin className="w-4 h-4 text-[#90A955]" />
                      <input
                        value={rackDrafts[booking.id] ?? ""}
                        onChange={(event) =>
                          setRackDrafts((previous) => ({
                            ...previous,
                            [booking.id]: event.target.value,
                          }))
                        }
                        placeholder="Rack B - Shelf 3"
                        className="h-10 w-40 bg-transparent text-xs text-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void assignRack(booking.id)}
                      className="h-10 px-4 rounded-full bg-[#90A955] text-[#0D1B0E] font-bold text-xs"
                    >
                      Assign
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </KitchenShell>
  );
}
