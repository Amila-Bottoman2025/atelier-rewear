"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { addLine, computeTotals, removeLine, setLineQuantity, type CartLine, type CartTotals } from "@/lib/cart";
import { DEFAULT_SETTINGS } from "@/lib/store-defaults";
import type { StoreSettings } from "@/lib/types";

const LINES_KEY = "aw:cart:v1";
const NOTE_KEY = "aw:cart-note:v1";

interface CartStoreState {
  lines: CartLine[];
  note: string;
  loaded: boolean;
}

const SERVER_SNAPSHOT: CartStoreState = { lines: [], note: "", loaded: false };
let clientState: CartStoreState = SERVER_SNAPSHOT;
let loadedOnce = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): CartStoreState {
  return clientState;
}

function getServerSnapshot(): CartStoreState {
  return SERVER_SNAPSHOT;
}

function readStoredLines(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(LINES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartLine =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as CartLine).productId === "string" &&
        typeof (item as CartLine).priceCents === "number" &&
        typeof (item as CartLine).quantity === "number",
    );
  } catch {
    return [];
  }
}

function readStoredNote(): string {
  try {
    return window.localStorage.getItem(NOTE_KEY) ?? "";
  } catch {
    return "";
  }
}

function persistLines(lines: CartLine[]) {
  try {
    window.localStorage.setItem(LINES_KEY, JSON.stringify(lines));
  } catch {
    // Storage can be full or blocked; the cart still works for this session.
  }
}

function loadFromStorage() {
  if (loadedOnce || typeof window === "undefined") return;
  loadedOnce = true;
  clientState = { lines: readStoredLines(), note: readStoredNote(), loaded: true };
  emit();
}

function updateStore(patch: Partial<CartStoreState>) {
  clientState = { ...clientState, ...patch };
  if (patch.lines) persistLines(patch.lines);
  if (patch.note !== undefined) {
    try {
      window.localStorage.setItem(NOTE_KEY, patch.note);
    } catch {
      // ignore
    }
  }
  emit();
}

interface CartContextValue {
  lines: CartLine[];
  totals: CartTotals;
  settings: StoreSettings;
  hydrated: boolean;
  isOpen: boolean;
  notice: string | null;
  note: string;
  openCart: () => void;
  closeCart: () => void;
  addItem: (line: Omit<CartLine, "quantity">) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  refresh: () => Promise<void>;
  setNote: (value: string) => void;
  dismissNotice: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const store = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const { lines, note, loaded: hydrated } = store;
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [isOpen, setIsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);

  const refresh = useCallback(async () => {
    if (!clientState.loaded) return;
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: clientState.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) }),
        cache: "no-store",
      });
      if (!response.ok) return;
      const payload = (await response.json()) as
        | { success: true; data: { lines: CartLine[]; settings: StoreSettings; removed: number } }
        | { success: false };
      if (!payload.success) return;
      setSettings(payload.data.settings);
      const same =
        payload.data.lines.length === clientState.lines.length &&
        payload.data.lines.every((line, index) => line.productId === clientState.lines[index]?.productId && line.priceCents === clientState.lines[index]?.priceCents);
      if (!same) updateStore({ lines: payload.data.lines });
      if (payload.data.removed > 0) {
        setNotice(
          payload.data.removed === 1
            ? "One piece in your cart is no longer available and was removed."
            : `${payload.data.removed} pieces in your cart are no longer available and were removed.`,
        );
      }
    } catch {
      // Offline or preview without API: keep the local lines as they are.
    }
  }, []);

  // Load the saved cart after hydration, then re-price it against live stock.
  useEffect(() => {
    loadFromStorage();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    // Re-price after paint so the first render stays instant.
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [hydrated, refresh]);

  const openCart = useCallback(() => {
    lastTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setIsOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setIsOpen(false);
    const trigger = lastTrigger.current;
    if (trigger) window.setTimeout(() => trigger.focus(), 0);
  }, []);

  const addItem = useCallback(
    (line: Omit<CartLine, "quantity">) => {
      lastTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      updateStore({ lines: addLine(clientState.lines, line, 1) });
      setNotice(null);
      setIsOpen(true);
      window.setTimeout(() => void refresh(), 50);
    },
    [refresh],
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    updateStore({ lines: setLineQuantity(clientState.lines, productId, quantity) });
  }, []);

  const removeItem = useCallback((productId: string) => {
    updateStore({ lines: removeLine(clientState.lines, productId) });
  }, []);

  const clearCart = useCallback(() => {
    updateStore({ lines: [] });
  }, []);

  const setNote = useCallback((value: string) => {
    updateStore({ note: value });
  }, []);

  const totals = useMemo(() => computeTotals(lines, settings), [lines, settings]);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      totals,
      settings,
      hydrated,
      isOpen,
      notice,
      note,
      openCart,
      closeCart,
      addItem,
      setQuantity,
      removeItem,
      clearCart,
      refresh,
      setNote,
      dismissNotice: () => setNotice(null),
    }),
    [lines, totals, settings, hydrated, isOpen, notice, note, openCart, closeCart, addItem, setQuantity, removeItem, clearCart, refresh, setNote],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
