"use client";

import React, { useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Home,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  AddressLabel,
  SavedAddress,
  useStore,
} from "@/context/StoreContext";
import { PincodeLookupResult } from "@/lib/pincodeFallback";

const LABEL_OPTIONS: AddressLabel[] = ["Home", "Work", "Other"];

interface SavedAddressEditorProps {
  mode: "compact" | "expanded";
  onDone?: () => void;
}

export function SavedAddressEditor({ mode, onDone }: SavedAddressEditorProps) {
  const {
    savedAddresses,
    selectedAddress,
    selectAddress,
    upsertSavedAddress,
    deleteSavedAddress,
  } = useStore();

  const [formOpen, setFormOpen] = useState(savedAddresses.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState<AddressLabel>("Home");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openBlankForm = () => {
    setEditingId(null);
    setLabel("Home");
    setFullName("");
    setPhone("");
    setPincode("");
    setCity("");
    setStateName("");
    setAddressLine("");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (addr: SavedAddress) => {
    setEditingId(addr.id);
    setLabel(addr.label);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setPincode(addr.pincode);
    setCity(addr.city);
    setStateName(addr.state);
    setAddressLine(addr.addressLine);
    setFormError(null);
    setFormOpen(true);
  };

  const handlePinChange = async (rawPin: string) => {
    const clean = rawPin.replace(/\D/g, "").slice(0, 6);
    setPincode(clean);
    if (!/^[1-9][0-9]{5}$/.test(clean)) return;

    setPinLoading(true);
    try {
      const res = await fetch(`/api/pincode/${clean}`);
      if (res.ok) {
        const data = (await res.json()) as PincodeLookupResult;
        if (data?.city) setCity(data.city);
        if (data?.state) setStateName(data.state);
      }
    } catch {
      // Ignore offline/network timeout cleanly
    } finally {
      setPinLoading(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setFormError("Please enter the recipient's full name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setFormError("Enter a valid 10-digit Indian mobile number starting with 6–9.");
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      setFormError("Enter a valid 6-digit Indian PIN code.");
      return;
    }
    if (
      city.trim().length < 2 ||
      stateName.trim().length < 2 ||
      addressLine.trim().length < 5
    ) {
      setFormError("Please complete house/street details, city, and state.");
      return;
    }

    upsertSavedAddress({
      id: editingId ?? undefined,
      label,
      fullName,
      phone,
      pincode,
      city,
      state: stateName,
      addressLine,
    });

    setFormError(null);
    setEditingId(null);
    setFormOpen(false);
    if (mode === "compact") {
      onDone?.();
    }
  };

  const labelIcon = (addrLabel: AddressLabel) => {
    if (addrLabel === "Home") return <Home className="h-3 w-3 text-[#E5C468]" />;
    if (addrLabel === "Work") return <Briefcase className="h-3 w-3 text-[#E5C468]" />;
    return <MapPin className="h-3 w-3 text-[#E5C468]" />;
  };

  return (
    <div className="space-y-3">
      {savedAddresses.length > 0 && (
        <div
          className={
            mode === "expanded"
              ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
              : "space-y-2"
          }
        >
          {savedAddresses.map((addr) => {
            const isSelected = selectedAddress?.id === addr.id;
            return (
              <div
                key={addr.id}
                onClick={() => selectAddress(addr.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectAddress(addr.id);
                  }
                }}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-colors ${
                  isSelected
                    ? "border-[rgba(212,175,55,0.6)] bg-[#17130C]"
                    : "border-white/10 bg-[#0B0B0D] hover:border-[rgba(212,175,55,0.35)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? "border-[#D4AF37] bg-[#D4AF37] text-[#070708]"
                          : "border-white/30"
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="h-3 w-3" />}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(212,175,55,0.28)] bg-[#070708] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#E5C468]">
                      {labelIcon(addr.label)}
                      {addr.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditForm(addr);
                      }}
                      aria-label={`Edit ${addr.label} address`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#A8A095] transition-colors hover:bg-white/5 hover:text-[#F7F3EB]"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSavedAddress(addr.id);
                      }}
                      aria-label={`Delete ${addr.label} address`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#A8A095] transition-colors hover:bg-white/5 hover:text-red-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <p className="mt-2 text-xs font-semibold text-[#F7F3EB]">
                  {addr.fullName}{" "}
                  <span className="tabular-nums font-normal text-[#DDD6C8]">
                    • {addr.phone}
                  </span>
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#DDD6C8]">
                  {addr.addressLine}, {addr.city}, {addr.state} -{" "}
                  <span className="tabular-nums">{addr.pincode}</span>
                </p>
              </div>
            );
          })}
        </div>
      )}

      {!formOpen ? (
        <button
          type="button"
          onClick={openBlankForm}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.3)] bg-[#0E0D0C] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#E5C468] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add New Address
        </button>
      ) : (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-2xl border border-[rgba(212,175,55,0.28)] bg-[#070708]/90 p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#E5C468]">
              {editingId ? "Edit Address" : "New Delivery Address"}
            </span>
            <div className="flex gap-1">
              {LABEL_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setLabel(opt)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors ${
                    label === opt
                      ? "bg-[#D4AF37] text-[#070708]"
                      : "border border-white/15 text-[#A8A095] hover:text-[#F7F3EB]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded-xl border border-white/15 bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="10-Digit Mobile"
              className="tabular-nums w-full rounded-xl border border-white/15 bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
            />
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => void handlePinChange(e.target.value)}
                placeholder="6-Digit PIN (auto-fills City)"
                className="tabular-nums w-full rounded-xl border border-white/15 bg-[#0E0D0C] px-3 py-2 pr-8 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
              />
              {pinLoading && (
                <Loader2 className="absolute right-2.5 top-2.5 h-3.5 w-3.5 animate-spin text-[#D4AF37]" />
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="w-full rounded-xl border border-white/15 bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
              />
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                className="w-full rounded-xl border border-white/15 bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <input
            type="text"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="House / Flat No., Building, Street & Landmark"
            className="w-full rounded-xl border border-white/15 bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
          />

          {formError && <p className="text-[11px] text-red-300">{formError}</p>}

          <div className="flex items-center justify-end gap-2">
            {savedAddresses.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setFormError(null);
                  setEditingId(null);
                }}
                className="min-h-[34px] rounded-full border border-white/15 px-3.5 py-1 text-[11px] text-[#DDD6C8] hover:text-[#F7F3EB]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="gold-button min-h-[36px] rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]"
            >
              Save Address
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
