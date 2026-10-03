import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";

const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-roboto" });

export const metadata: Metadata = {
  title: "Forecover · Protection that sees what's coming",
  description: "AI-native protection subscription: set a budget, AI aims it where the risk is, verified prevention earns rewards.",
};

export const viewport: Viewport = {
  themeColor: "#0a0842",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={roboto.variable}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
