"use client";

import { MiniCartDrawer } from "@/app/components/mini-cart-drawer";
import { SupportWidgets } from "@/app/components/support-widgets";
import { ConsentCentre } from "@/app/components/consent-centre";
import { PwaInstallBanner } from "@/app/components/pwa-install-banner";
import { SocialProofToast } from "@/app/components/social-proof-toast";
import { ExitIntentModal } from "@/app/components/exit-intent-modal";

export function StorefrontWidgets() {
  return (
    <>
      <MiniCartDrawer />
      <SupportWidgets />
      <ConsentCentre />
      <PwaInstallBanner />
      <SocialProofToast />
      <ExitIntentModal />
    </>
  );
}
