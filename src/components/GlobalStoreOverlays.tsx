"use client";

import { BagDrawer } from "@/components/BagDrawer";
import { CheckoutModal } from "@/components/CheckoutModal";
import { FlyToCartOverlay } from "@/components/FlyToCartOverlay";

export function GlobalStoreOverlays() {
  return (
    <>
      <BagDrawer />
      <CheckoutModal />
      <FlyToCartOverlay />
    </>
  );
}
