"use client";

import { Suspense } from "react";
import { MiniCartDrawer } from "@/app/components/mini-cart-drawer";
import { SupportWidgets } from "@/app/components/support-widgets";
import { EngagementBanners } from "@/app/components/engagement-banners";
import { ConsentCentre } from "@/app/components/consent-centre";
import { PwaInstallBanner } from "@/app/components/pwa-install-banner";
import { SocialProofToast } from "@/app/components/social-proof-toast";
import { ExitIntentModal } from "@/app/components/exit-intent-modal";

export function StorefrontWidgets() {
  return (
    <>
      <EngagementBanners />
      <MiniCartDrawer />
      <Suspense fallback={null}>
        <SupportWidgets />
      </Suspense>
      <ConsentCentre />
      <PwaInstallBanner />
      <Suspense fallback={null}>
        <SocialProofToast />
      </Suspense>
      <ExitIntentModal />
    </>
  );
}
