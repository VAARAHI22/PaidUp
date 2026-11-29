import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Used automatically for Hindi (Devanagari) text.
const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const description =
  "AI invoice and quote maker for Indian freelancers. GST-correct quotes, UPI QR invoices and polite payment reminders.";

export const metadata: Metadata = {
  title: "PaidUp: From voice note to getting paid",
  description,
  applicationName: "PaidUp",
  appleWebApp: { capable: true, title: "PaidUp", statusBarStyle: "default" },
  openGraph: {
    title: "PaidUp: From voice note to getting paid",
    description,
    siteName: "PaidUp",
    locale: "en_IN",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F5F0",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${devanagari.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
