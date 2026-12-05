import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppRoutePreloader } from "@/components/navigation/app-route-preloader";
import { NotificationScheduler } from "@/components/notifications/notification-scheduler";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { AppDataEffects } from "@/components/storage/app-data-effects";
import { StorageProvider } from "@/components/storage/storage-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Daily OS",
    template: "%s · Daily OS",
  },
  description: "A private, offline-first daily routine and productivity tracker.",
  applicationName: "Daily OS",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Daily OS",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f7fb",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body data-storage-schema="9">
        <PwaProvider>
          <StorageProvider>
            <AppDataEffects />
            <NotificationScheduler />
            <AppRoutePreloader>{children}</AppRoutePreloader>
          </StorageProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
