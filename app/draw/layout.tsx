import type { Metadata } from "next";
import "../globals.css";
import { fontVariables } from "@/lib/fonts";
import { lottery } from "@/content/lottery";

export const metadata: Metadata = {
  title: `${lottery.title} — BANZ`,
  robots: { index: false, follow: false },
};

/** Full-screen page for the projector or TV: no site header or footer. */
export default function DrawLayout({ children }: LayoutProps<"/draw">) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-dvh overflow-hidden bg-maroon-deep text-on-dark antialiased">{children}</body>
    </html>
  );
}
