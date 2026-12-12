import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { FlowStageProvider } from "@/lib/flowstage-store";
import { GlobalDynamicBackdrop } from "@/components/layout/global-dynamic-backdrop";
import { Navbar } from "@/components/layout/navbar";
import { LazyGlobalOverlays } from "@/components/layout/lazy-global-overlays";
import { ToastBanner } from "@/components/layout/toast-banner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FlowStage · 心流演练场",
  description:
    "证据驱动 · 端云协同的一站式防穿帮简历精修、答辩 PPT 共创与多模态模拟演练平台。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen antialiased bg-transparent overflow-x-clip">
        <FlowStageProvider>
          <GlobalDynamicBackdrop />
          <Navbar />
          <main className="relative z-10 pb-12 overflow-x-clip">{children}</main>
          <LazyGlobalOverlays />
          <ToastBanner />
        </FlowStageProvider>
      </body>
    </html>
  );
}
