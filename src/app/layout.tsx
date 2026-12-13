import type { Metadata } from "next";
import { Barlow_Condensed, Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

// Typefaces chosen in docs/07 §2.3 (both have the `vietnamese` subset).
const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "800"],
});

/** Scores, table numbers and headings on the public pages. */
const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Bóng bàn AH",
  description: "Lịch, bảng đấu, kết quả và sơ đồ nhánh các giải bóng bàn của CLB Bóng bàn AH.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions add attributes to <html>; that is the only mismatch ignored here.
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${barlowCondensed.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
