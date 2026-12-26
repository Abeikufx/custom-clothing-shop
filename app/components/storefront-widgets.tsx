"use client";

import { MiniCartDrawer } from "@/app/components/mini-cart-drawer";
import { SupportWidgets } from "@/app/components/support-widgets";
import { EngagementBanners } from "@/app/components/engagement-banners";

export function StorefrontWidgets() {
  return (
    <>
      <EngagementBanners />
      <MiniCartDrawer />
      <SupportWidgets />
    </>
  );
}
