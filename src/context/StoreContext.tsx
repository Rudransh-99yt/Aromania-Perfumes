"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  BottleSize,
  FRAGRANCE_MAP,
  FRAGRANCES,
  FragranceId,
  STORE_CONFIG,
  TrayPackSize,
} from "@/config/storeConfig";
import {
  calculateOrderTotals,
  CartItem,
  clampQty,
  generateCashbackVoucherCode,
  getTrayPackSpec,
  GiftNotePayload,
  makeDuoItemKey,
  makeSingleItemKey,
  OrderTotals,
  PaymentMethod,
  SavedVoucher,
  validateCouponCode,
} from "@/lib/pricing";

export interface FlightInstance {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  imageSrc: string;
  sizeLabel: string;
  scentLabel: string;
  accentColor: string;
  onArrive: () => void;
}

export interface ToastNotice {
  id: string;
  message: string;
}

export type AddressLabel = "Home" | "Work" | "Other";

export interface SavedAddress {
  id: string;
  label: AddressLabel;
  fullName: string;
  phone: string;
  pincode: string;
  city: string;
  state: string;
  addressLine: string;
}

function isValidSavedAddress(raw: unknown): raw is SavedAddress {
  if (!raw || typeof raw !== "object") return false;
  const addr = raw as Partial<SavedAddress>;
  return (
    typeof addr.id === "string" &&
    (addr.label === "Home" || addr.label === "Work" || addr.label === "Other") &&
    typeof addr.fullName === "string" &&
    typeof addr.phone === "string" &&
    typeof addr.pincode === "string" &&
    typeof addr.city === "string" &&
    typeof addr.state === "string" &&
    typeof addr.addressLine === "string"
  );
}

function isValidAddressArray(val: unknown): val is SavedAddress[] {
  return Array.isArray(val) && val.every(isValidSavedAddress);
}

function isValidStoredCartItem(raw: unknown): raw is CartItem {
  if (!raw || typeof raw !== "object") return false;
  const item = raw as Partial<CartItem>;
  if (typeof item.key !== "string" || typeof item.qty !== "number") return false;
  if (item.kind === "duo") {
    return (
      (item.size === "duo" || item.size === "trio" || item.size === "vault6") &&
      Array.isArray(item.duoSelection) &&
      item.duoSelection.every(
        (id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(FRAGRANCE_MAP, id)
      )
    );
  }
  return (
    item.kind === "single" &&
    typeof item.id === "string" &&
    Object.prototype.hasOwnProperty.call(FRAGRANCE_MAP, item.id) &&
    (item.size === "50ml" || item.size === "10ml")
  );
}

function isValidCartArray(val: unknown): val is CartItem[] {
  return Array.isArray(val) && val.every(isValidStoredCartItem);
}

interface AddToBagFlightInput {
  item:
    | { kind: "single"; id: FragranceId; size: BottleSize; qty?: number }
    | {
        kind: "duo";
        traySize?: TrayPackSize;
        duoSelection: FragranceId[];
        qty?: number;
      };
  scentLabel: string;
  sizeLabel: string;
  imageSrc?: string;
  accentColor?: string;
  sourceEl?: HTMLElement | null;
}

interface StoreContextValue {
  cart: CartItem[];
  isHydrated: boolean;
  vouchers: SavedVoucher[];
  activeAvailableVoucher: SavedVoucher | null;
  giftNote: GiftNotePayload;
  setGiftNote: (next: GiftNotePayload) => void;
  clearGiftNote: () => void;
  appliedCouponCode: string | null;
  totals: OrderTotals;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  checkoutOpen: boolean;
  setCheckoutOpen: (open: boolean) => void;
  bagButtonRef: React.RefObject<HTMLButtonElement | null>;
  bagImpactTick: number;
  activeVaultIndex: number;
  setActiveVaultIndex: React.Dispatch<React.SetStateAction<number>>;
  selectVaultFragrance: (id: FragranceId) => void;
  flights: FlightInstance[];
  removeFlight: (id: string) => void;
  toast: ToastNotice | null;
  dismissToast: () => void;
  addToBagWithFlight: (input: AddToBagFlightInput) => void;
  addItemImmediate: (input: AddToBagFlightInput) => void;
  updateItemQty: (key: string, qty: number) => void;
  switchItemSize: (key: string, nextSize: BottleSize) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; error?: string };
  removeCoupon: () => void;
  issueCashbackVoucher: (orderId: string, preferredCode?: string) => SavedVoucher;
  markVoucherUsed: (code: string) => void;
  computeTotalsForMethod: (method: PaymentMethod) => OrderTotals;
  savedAddresses: SavedAddress[];
  selectedAddressId: string | null;
  selectedAddress: SavedAddress | null;
  selectAddress: (id: string) => void;
  upsertSavedAddress: (
    input: Omit<SavedAddress, "id"> & { id?: string }
  ) => SavedAddress;
  deleteSavedAddress: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const EMPTY_CART: CartItem[] = [];
const EMPTY_VOUCHERS: SavedVoucher[] = [];
const EMPTY_ADDRESSES: SavedAddress[] = [];
const EMPTY_GIFT_NOTE: GiftNotePayload = {
  enabled: false,
  recipientName: "",
  message: "",
};

const storageListeners = new Set<() => void>();
const snapshotCache: Record<string, { raw: string | null; parsed: unknown }> = {};

function notifyStorageChange() {
  storageListeners.forEach((listener) => listener());
}

function subscribeStorage(callback: () => void): () => void {
  storageListeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    storageListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function readLocalValue<T>(
  key: string,
  fallback: T,
  validate: (val: unknown) => boolean
): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (snapshotCache[key] && snapshotCache[key].raw === raw) {
      return snapshotCache[key].parsed as T;
    }
    if (!raw) {
      snapshotCache[key] = { raw: null, parsed: fallback };
      return fallback;
    }
    const parsed = JSON.parse(raw);
    const safe = validate(parsed) ? (parsed as T) : fallback;
    snapshotCache[key] = { raw, parsed: safe };
    return safe;
  } catch {
    return fallback;
  }
}

function writeLocalValue<T>(key: string, next: T): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(key, raw);
    snapshotCache[key] = { raw, parsed: next };
  } catch {
    // Ignore storage quota or privacy-mode blocks
  }
  notifyStorageChange();
}

const emptySubscribe = () => () => {};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const cart = useSyncExternalStore(
    subscribeStorage,
    () =>
      readLocalValue<CartItem[]>(
        STORE_CONFIG.storageKeys.cart,
        EMPTY_CART,
        isValidCartArray
      ),
    () => EMPTY_CART
  );

  const vouchers = useSyncExternalStore(
    subscribeStorage,
    () =>
      readLocalValue<SavedVoucher[]>(
        STORE_CONFIG.storageKeys.vouchers,
        EMPTY_VOUCHERS,
        Array.isArray
      ),
    () => EMPTY_VOUCHERS
  );

  const giftNote = useSyncExternalStore(
    subscribeStorage,
    () =>
      readLocalValue<GiftNotePayload>(
        STORE_CONFIG.storageKeys.giftNote,
        EMPTY_GIFT_NOTE,
        (val) => Boolean(val && typeof val === "object")
      ),
    () => EMPTY_GIFT_NOTE
  );

  const savedAddresses = useSyncExternalStore(
    subscribeStorage,
    () =>
      readLocalValue<SavedAddress[]>(
        STORE_CONFIG.storageKeys.addresses,
        EMPTY_ADDRESSES,
        isValidAddressArray
      ),
    () => EMPTY_ADDRESSES
  );

  const storedSelectedAddressId = useSyncExternalStore(
    subscribeStorage,
    () =>
      readLocalValue<string>(
        STORE_CONFIG.storageKeys.selectedAddressId,
        "",
        (val) => typeof val === "string"
      ),
    () => ""
  );

  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null
  );
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [bagImpactTick, setBagImpactTick] = useState(0);
  const [activeVaultIndex, setActiveVaultIndex] = useState(0);
  const [flights, setFlights] = useState<FlightInstance[]>([]);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const selectVaultFragrance = useCallback((id: FragranceId) => {
    const idx = FRAGRANCES.findIndex((f) => f.id === id);
    if (idx >= 0) {
      setActiveVaultIndex(idx);
    }
  }, []);

  const bagButtonRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const flightSeqRef = useRef(0);
  const toastSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const setGiftNote = useCallback((next: GiftNotePayload) => {
    writeLocalValue(STORE_CONFIG.storageKeys.giftNote, next);
  }, []);

  const clearGiftNote = useCallback(() => {
    writeLocalValue(STORE_CONFIG.storageKeys.giftNote, EMPTY_GIFT_NOTE);
  }, []);

  const usedVoucherCodes = useMemo(
    () => vouchers.filter((v) => v.used).map((v) => v.code.toUpperCase()),
    [vouchers]
  );

  const activeAvailableVoucher = useMemo(
    () => vouchers.find((v) => !v.used) ?? null,
    [vouchers]
  );

  const computeTotalsForMethod = useCallback(
    (method: PaymentMethod) =>
      calculateOrderTotals({
        items: cart,
        couponCode: appliedCouponCode,
        paymentMethod: method,
        usedVoucherCodes,
      }),
    [cart, appliedCouponCode, usedVoucherCodes]
  );

  const totals = useMemo(
    () => computeTotalsForMethod("card"),
    [computeTotalsForMethod]
  );

  const commitItemToCart = useCallback((input: AddToBagFlightInput["item"]) => {
    const prev = readLocalValue<CartItem[]>(
      STORE_CONFIG.storageKeys.cart,
      EMPTY_CART,
      Array.isArray
    );
    const addQty = clampQty(input.qty ?? 1);

    let next: CartItem[];
    if (input.kind === "duo") {
      const inferredSize: TrayPackSize =
        input.traySize ??
        (input.duoSelection.length === 6
          ? "vault6"
          : input.duoSelection.length === 3
            ? "trio"
            : "duo");
      const traySpec = getTrayPackSpec(inferredSize);
      const key = makeDuoItemKey(input.duoSelection, traySpec.size);
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        next = prev.map((i) =>
          i.key === key ? { ...i, qty: clampQty(i.qty + addQty) } : i
        );
      } else {
        next = [
          ...prev,
          {
            key,
            kind: "duo",
            id: traySpec.productId,
            size: traySpec.size,
            qty: addQty,
            duoSelection: input.duoSelection,
          },
        ];
      }
    } else {
      const key = makeSingleItemKey(input.id, input.size);
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        next = prev.map((i) =>
          i.key === key ? { ...i, qty: clampQty(i.qty + addQty) } : i
        );
      } else {
        next = [
          ...prev,
          {
            key,
            kind: "single",
            id: input.id,
            size: input.size,
            qty: addQty,
          },
        ];
      }
    }

    writeLocalValue(STORE_CONFIG.storageKeys.cart, next);
  }, []);

  const showToastMessage = useCallback((message: string) => {
    toastSeqRef.current += 1;
    const id = `toast-${toastSeqRef.current}`;
    setToast({ id, message });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const removeFlight = useCallback((id: string) => {
    setFlights((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const addToBagWithFlight = useCallback(
    (input: AddToBagFlightInput) => {
      const startRect = input.sourceEl?.getBoundingClientRect();
      const endRect = bagButtonRef.current?.getBoundingClientRect();

      const rawStartX = startRect
        ? startRect.left + startRect.width / 2
        : window.innerWidth / 2;
      const rawStartY = startRect
        ? startRect.top + startRect.height / 2
        : window.innerHeight * 0.72;
      const startX = Math.max(
        52,
        Math.min(window.innerWidth - 52, rawStartX)
      );
      const startY = Math.max(
        84,
        Math.min(window.innerHeight - 64, rawStartY)
      );
      const endX = endRect
        ? endRect.left + endRect.width / 2
        : window.innerWidth - 44;
      const endY = endRect ? endRect.top + endRect.height / 2 : 32;

      const resolvedImageSrc =
        input.imageSrc ??
        (input.item.kind === "duo" || input.item.size === "10ml"
          ? STORE_CONFIG.assets.testersBanner
          : FRAGRANCE_MAP[input.item.id].heroImage);

      flightSeqRef.current += 1;
      const flightId = `flight-${flightSeqRef.current}`;

      const onArrive = () => {
        commitItemToCart(input.item);
        setBagImpactTick((tick) => tick + 1);
        showToastMessage(
          `Added ${input.scentLabel} (${input.sizeLabel}) to Bag`
        );
      };

      setFlights((prev) => [
        ...prev,
        {
          id: flightId,
          startX,
          startY,
          endX,
          endY,
          imageSrc: resolvedImageSrc,
          sizeLabel: input.sizeLabel,
          scentLabel: input.scentLabel,
          accentColor: input.accentColor ?? "#D4AF37",
          onArrive,
        },
      ]);
    },
    [commitItemToCart, showToastMessage]
  );

  const addItemImmediate = useCallback(
    (input: AddToBagFlightInput) => {
      commitItemToCart(input.item);
      setBagImpactTick((tick) => tick + 1);
      showToastMessage(`Added ${input.scentLabel} (${input.sizeLabel}) to Bag`);
    },
    [commitItemToCart, showToastMessage]
  );

  const updateItemQty = useCallback((key: string, qty: number) => {
    const nextQty = clampQty(qty);
    const prev = readLocalValue<CartItem[]>(
      STORE_CONFIG.storageKeys.cart,
      EMPTY_CART,
      Array.isArray
    );
    const next = prev.map((item) =>
      item.key === key ? { ...item, qty: nextQty } : item
    );
    writeLocalValue(STORE_CONFIG.storageKeys.cart, next);
  }, []);

  const switchItemSize = useCallback((key: string, nextSize: BottleSize) => {
    const prev = readLocalValue<CartItem[]>(
      STORE_CONFIG.storageKeys.cart,
      EMPTY_CART,
      Array.isArray
    );
    const target = prev.find((i) => i.key === key);
    if (!target || target.kind !== "single" || target.size === nextSize) {
      return;
    }

    const nextKey = makeSingleItemKey(target.id, nextSize);
    const existingNext = prev.find((i) => i.key === nextKey);

    const next = existingNext
      ? prev
          .filter((i) => i.key !== key)
          .map((i) =>
            i.key === nextKey
              ? { ...i, qty: clampQty(i.qty + target.qty) }
              : i
          )
      : prev.map((i) =>
          i.key === key && i.kind === "single"
            ? { ...i, key: nextKey, size: nextSize }
            : i
        );

    writeLocalValue(STORE_CONFIG.storageKeys.cart, next);

    const hasRemaining50ml = next.some(
      (i) => i.kind === "single" && i.size === "50ml"
    );
    if (!hasRemaining50ml && appliedCouponCode?.startsWith(STORE_CONFIG.coupons.cashbackPrefix)) {
      setAppliedCouponCode(null);
    }
  }, [appliedCouponCode]);

  const removeItem = useCallback((key: string) => {
    const prev = readLocalValue<CartItem[]>(
      STORE_CONFIG.storageKeys.cart,
      EMPTY_CART,
      isValidCartArray
    );
    const next = prev.filter((item) => item.key !== key);
    writeLocalValue(STORE_CONFIG.storageKeys.cart, next);

    if (next.length === 0) {
      setAppliedCouponCode(null);
      return;
    }
    const hasRemaining50ml = next.some(
      (i) => i.kind === "single" && i.size === "50ml"
    );
    if (!hasRemaining50ml && appliedCouponCode?.startsWith(STORE_CONFIG.coupons.cashbackPrefix)) {
      setAppliedCouponCode(null);
    }
  }, [appliedCouponCode]);

  const clearCart = useCallback(() => {
    writeLocalValue(STORE_CONFIG.storageKeys.cart, EMPTY_CART);
    setAppliedCouponCode(null);
  }, []);

  const applyCoupon = useCallback(
    (rawCode: string): { ok: boolean; error?: string } => {
      const has50ml = cart.some(
        (item) => item.kind === "single" && item.size === "50ml"
      );
      const check = validateCouponCode(rawCode, {
        has50ml,
        usedCodes: usedVoucherCodes,
      });

      if (!check.valid) {
        return { ok: false, error: check.reason };
      }

      setAppliedCouponCode(check.normalizedCode);
      return { ok: true };
    },
    [cart, usedVoucherCodes]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
  }, []);

  const issueCashbackVoucher = useCallback(
    (orderId: string, preferredCode?: string): SavedVoucher => {
      const code = (
        preferredCode || generateCashbackVoucherCode()
      ).toUpperCase();
      const voucher: SavedVoucher = {
        code,
        amount: STORE_CONFIG.coupons.cashbackAmount,
        createdAt: new Date().toISOString(),
        used: false,
        orderId,
      };
      const prev = readLocalValue<SavedVoucher[]>(
        STORE_CONFIG.storageKeys.vouchers,
        EMPTY_VOUCHERS,
        Array.isArray
      );
      if (!prev.some((v) => v.code.toUpperCase() === code)) {
        writeLocalValue(STORE_CONFIG.storageKeys.vouchers, [voucher, ...prev]);
      }
      return voucher;
    },
    []
  );

  const markVoucherUsed = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase();
    const prev = readLocalValue<SavedVoucher[]>(
      STORE_CONFIG.storageKeys.vouchers,
      EMPTY_VOUCHERS,
      Array.isArray
    );
    writeLocalValue(
      STORE_CONFIG.storageKeys.vouchers,
      prev.map((v) =>
        v.code.toUpperCase() === normalized ? { ...v, used: true } : v
      )
    );
  }, []);

  const selectedAddress = useMemo(() => {
    if (savedAddresses.length === 0) return null;
    return (
      savedAddresses.find((a) => a.id === storedSelectedAddressId) ??
      savedAddresses[0]
    );
  }, [savedAddresses, storedSelectedAddressId]);

  const selectedAddressId = selectedAddress?.id ?? null;

  const selectAddress = useCallback((id: string) => {
    writeLocalValue(STORE_CONFIG.storageKeys.selectedAddressId, id);
  }, []);

  const upsertSavedAddress = useCallback(
    (input: Omit<SavedAddress, "id"> & { id?: string }): SavedAddress => {
      const id =
        input.id ||
        (typeof globalThis.crypto?.randomUUID === "function"
          ? `addr-${globalThis.crypto.randomUUID().slice(0, 8)}`
          : `addr-${Date.now().toString(36)}`);
      const nextAddr: SavedAddress = {
        id,
        label: input.label,
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        pincode: input.pincode.trim(),
        city: input.city.trim(),
        state: input.state.trim(),
        addressLine: input.addressLine.trim(),
      };
      const prev = readLocalValue<SavedAddress[]>(
        STORE_CONFIG.storageKeys.addresses,
        EMPTY_ADDRESSES,
        isValidAddressArray
      );
      const exists = prev.some((a) => a.id === id);
      const nextList = exists
        ? prev.map((a) => (a.id === id ? nextAddr : a))
        : [nextAddr, ...prev];
      writeLocalValue(STORE_CONFIG.storageKeys.addresses, nextList);
      writeLocalValue(STORE_CONFIG.storageKeys.selectedAddressId, id);
      return nextAddr;
    },
    []
  );

  const deleteSavedAddress = useCallback(
    (id: string) => {
      const prev = readLocalValue<SavedAddress[]>(
        STORE_CONFIG.storageKeys.addresses,
        EMPTY_ADDRESSES,
        isValidAddressArray
      );
      const nextList = prev.filter((a) => a.id !== id);
      writeLocalValue(STORE_CONFIG.storageKeys.addresses, nextList);
      if (storedSelectedAddressId === id) {
        writeLocalValue(
          STORE_CONFIG.storageKeys.selectedAddressId,
          nextList[0]?.id ?? ""
        );
      }
    },
    [storedSelectedAddressId]
  );

  const value: StoreContextValue = {
    cart,
    isHydrated,
    vouchers,
    activeAvailableVoucher,
    giftNote,
    setGiftNote,
    clearGiftNote,
    appliedCouponCode,
    totals,
    bagOpen,
    setBagOpen,
    checkoutOpen,
    setCheckoutOpen,
    bagButtonRef,
    bagImpactTick,
    activeVaultIndex,
    setActiveVaultIndex,
    selectVaultFragrance,
    flights,
    removeFlight,
    toast,
    dismissToast,
    addToBagWithFlight,
    addItemImmediate,
    updateItemQty,
    switchItemSize,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    issueCashbackVoucher,
    markVoucherUsed,
    computeTotalsForMethod,
    savedAddresses,
    selectedAddressId,
    selectedAddress,
    selectAddress,
    upsertSavedAddress,
    deleteSavedAddress,
  };

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider.");
  }
  return ctx;
}
