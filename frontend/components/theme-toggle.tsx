"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type ThemeMode = "dark" | "light";
const STORAGE_KEY = "saffron-theme";
const THEME_EVENT = "saffron-theme-change";

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(THEME_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(THEME_EVENT, handler);
  };
}

function getSnapshot(): ThemeMode {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

function getServerSnapshot(): ThemeMode {
  return "dark";
}

function applyTheme(next: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (next === "light") {
    root.classList.add("light");
  } else {
    root.classList.remove("light");
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage restriction
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={() => applyTheme(isLight ? "dark" : "light")}
      aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
      title={isLight ? "Switch to dark mode" : "Switch to light mode"}
      className={`inline-flex items-center gap-1.5 h-9 sm:h-10 px-3 rounded-full bg-elevated border border-line text-xs font-semibold text-ink hover:bg-hover transition-colors cursor-pointer shrink-0 ${className}`}
    >
      {isLight ? (
        <Moon className="w-3.5 h-3.5 text-[#F97316]" />
      ) : (
        <Sun className="w-3.5 h-3.5 text-[#F59E0B]" />
      )}
      <span className="hidden sm:inline">{isLight ? "Dark" : "Light"}</span>
    </button>
  );
}
