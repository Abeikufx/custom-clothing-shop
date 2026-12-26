"use client";

import { MiniCartDrawer } from "@/app/components/mini-cart-drawer";
import { SupportWidgets } from "@/app/components/support-widgets";
import { EngagementBanners } from "@/app/components/engagement-banners";
import { ConsentCentre } from "@/app/components/consent-centre";
import { PwaInstallBanner } from "@/app/components/pwa-install-banner";

export function StorefrontWidgets() {
  return (
    <>
      <EngagementBanners />
      <MiniCartDrawer />
      <SupportWidgets />
      <ConsentCentre />
      <PwaInstallBanner />
    </>
  );
}
