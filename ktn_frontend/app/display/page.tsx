"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Flame, RefreshCw, Tv } from "lucide-react";
import { apiFetch } from "@/lib/api/client";

interface DisplayToken {
  token_code: string;
  item_name: string;
  quantity: number;
  counter: string;
  rack_slot: string;
  status: string;
  source: "ONLINE" | "WALK_IN";
  updated_at: string;
}

interface DisplayBoardResponse {
  ready: DisplayToken[];
  recently_collected: DisplayToken[];
}

export default function PickupDisplayPage() {
  const [board, setBoard] = useState<DisplayBoardResponse>({
    ready: [],
    recently_collected: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBoard = useCallback(async () => {
    try {
      const data = await apiFetch<DisplayBoardResponse>("/api/v1/display/board");
      setBoard(data);
      setError("");
    } catch {
      setError("Reconnecting to pickup board...");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const data = await apiFetch<DisplayBoardResponse>("/api/v1/display/board");
        if (!cancelled) {
          setBoard(data);
          setError("");
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError("Reconnecting to pickup board...");
          setLoading(false);
        }
      }
    };
    void poll();
    const id = setInterval(() => void poll(), 6000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Full-Screen Header */}
      <header className="border-b border-line bg-shell px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cta text-cta-ink flex items-center justify-center">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-none">
              SAFFRON Pickup Board
            </h1>
            <p className="text-xs text-muted-ink mt-1 flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5 text-accent" />
              Live counter display — please show your QR pass when collecting
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadBoard()}
            className="h-10 px-4 rounded-full bg-elevated border border-line text-xs font-semibold text-ink inline-flex items-center gap-2 hover:bg-hover cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href="/dashboard"
            className="h-10 px-4 rounded-full bg-elevated border border-line text-xs font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-hover"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Ops
          </Link>
        </div>
      </header>

      {error && (
        <div className="bg-accent-soft border-b border-accent/40 text-accent text-xs font-semibold text-center py-2">
          {error}
        </div>
      )}

      {/* Main Split Board */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-[1600px] w-full mx-auto">
        {/* READY NOW */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink">
              Ready for Pickup
            </h2>
            <span className="px-4 py-1 rounded-full bg-accent text-accent-ink font-display text-xl font-bold">
              {board.ready.length}
            </span>
          </div>

          {board.ready.length === 0 ? (
            <div className="flex-1 rounded-3xl bg-card border border-line flex items-center justify-center p-12 text-center">
              <p className="font-display text-2xl text-muted-ink">
                No orders waiting on the pickup rack right now.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {board.ready.map((tok) => (
                <div
                  key={`${tok.source}-${tok.token_code}`}
                  className="rounded-2xl bg-card border-2 border-accent p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-elevated border border-line text-[10px] font-bold uppercase tracking-wider text-muted-ink">
                      {tok.source === "WALK_IN" ? "Counter" : "Pre-Order"}
                    </span>
                    <span className="text-xs font-semibold text-accent">
                      {tok.counter}
                    </span>
                  </div>
                  <p className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-ink">
                    {tok.token_code}
                  </p>
                  <p className="text-sm font-medium text-muted-ink truncate">
                    {tok.quantity}× {tok.item_name}
                  </p>
                  <p className="text-xs font-semibold text-ink pt-1 border-t border-line">
                    Rack: {tok.rack_slot}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RECENTLY COLLECTED */}
        <section className="lg:col-span-4 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink inline-flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-[#0EA5E9]" />
              Collected
            </h2>
            <span className="text-sm font-semibold text-muted-ink">
              Recent
            </span>
          </div>

          <div className="space-y-2.5">
            {board.recently_collected.length === 0 ? (
              <p className="text-sm text-muted-ink py-6">
                Recently collected tokens will appear here.
              </p>
            ) : (
              board.recently_collected.map((tok) => (
                <div
                  key={`${tok.source}-${tok.token_code}`}
                  className="rounded-xl bg-elevated border border-line px-4 py-3 flex items-center justify-between gap-2"
                >
                  <span className="font-mono text-lg font-bold text-ink">
                    {tok.token_code}
                  </span>
                  <span className="text-xs font-semibold text-muted-ink">
                    {tok.source === "WALK_IN" ? "Walk-in" : tok.counter}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
