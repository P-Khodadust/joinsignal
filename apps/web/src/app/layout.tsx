import type { Metadata } from "next";
import { Familjen_Grotesk, Geist } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const familjen = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-familjen" });

export const metadata: Metadata = {
  title: { default: "JoinSignal", template: "%s · JoinSignal" },
  description:
    "Reports the people who really joined your Telegram channel to Meta, instead of everyone who clicked.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${familjen.variable}`}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
