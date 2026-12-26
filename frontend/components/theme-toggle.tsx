"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type ThemeMode = "dark" | "light";
const STORAGE_KEY = "saffron-theme";
const THEME_EVENT = "saffron-theme-change";

function readThemeFromDom(): ThemeMode {
  if (typeof document === "undefined") return "dark";
  const root = document.documentElement;
  if (root.dataset.theme === "light" || root.classList.contains("light")) {
    return "light";
  }
  return "dark";
}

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

function getServerSnapshot(): ThemeMode {
  return "dark";
}

function applyTheme(next: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(next);
  root.setAttribute("data-theme", next);
  root.style.colorScheme = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage restriction
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(
    subscribe,
    readThemeFromDom,
    getServerSnapshot
  );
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
        <Moon className="w-3.5 h-3.5 text-ink" />
      ) : (
        <Sun className="w-3.5 h-3.5 text-accent" />
      )}
      <span className="hidden sm:inline">{isLight ? "Dark" : "Light"}</span>
    </button>
  );
}
