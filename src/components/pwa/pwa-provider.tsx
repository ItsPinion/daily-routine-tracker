"use client";

import { createContext, useCallback, useEffect, useMemo, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaContextValue {
  isOnline: boolean;
  isInstalled: boolean;
  canInstall: boolean;
  serviceWorkerReady: boolean;
  registrationError: string | null;
  install: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

export const PwaContext = createContext<PwaContextValue | null>(null);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState(true);
  const [isInstalled, setIsInstalled] = useState(false);
  const [serviceWorkerReady, setServiceWorkerReady] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    let active = true;
    const verifyConnectivity = async () => {
      if (!navigator.onLine) {
        if (active) setIsOnline(false);
        return;
      }
      try {
        const response = await fetch("/manifest.webmanifest?connectivity-probe=1", {
          method: "HEAD",
          cache: "no-store",
          credentials: "same-origin",
        });
        if (active) setIsOnline(response.headers.get("X-Daily-OS-Network") !== "offline");
      } catch {
        if (active) setIsOnline(false);
      }
    };
    const syncConnectivity = () => void verifyConnectivity();
    const syncInstalled = () =>
      setIsInstalled(
        window.matchMedia("(display-mode: standalone)").matches ||
          Boolean((navigator as Navigator & { standalone?: boolean }).standalone),
      );
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };

    syncConnectivity();
    syncInstalled();
    window.addEventListener("online", syncConnectivity);
    window.addEventListener("offline", syncConnectivity);
    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then(() => navigator.serviceWorker.ready)
        .then(() => setServiceWorkerReady(true))
        .catch((error: unknown) => {
          setRegistrationError(
            error instanceof Error ? error.message : "Service worker registration failed.",
          );
        });
    }

    return () => {
      active = false;
      window.removeEventListener("online", syncConnectivity);
      window.removeEventListener("offline", syncConnectivity);
      window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    const navigateFromCache = (event: MouseEvent) => {
      if (navigator.onLine || event.defaultPrevented || event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a");
      if (!link || link.hasAttribute("download") || link.target === "_blank") return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.hash) return;
      event.preventDefault();
      window.location.assign(url.href);
    };
    document.addEventListener("click", navigateFromCache, true);
    return () => document.removeEventListener("click", navigateFromCache, true);
  }, []);

  const install = useCallback(async () => {
    if (!installPrompt) return "unavailable" as const;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstallPrompt(null);
    return choice.outcome;
  }, [installPrompt]);

  const value = useMemo<PwaContextValue>(
    () => ({
      isOnline,
      isInstalled,
      canInstall: installPrompt !== null,
      serviceWorkerReady,
      registrationError,
      install,
    }),
    [install, installPrompt, isInstalled, isOnline, registrationError, serviceWorkerReady],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
