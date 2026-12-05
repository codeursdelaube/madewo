import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Great_Vibes, Manrope } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Madéwo — Je vais te marier",
    template: "%s · Madéwo",
  },
  description:
    "Vos invitations, vos invités, votre grand jour. Tout au même endroit : carte d'invitation par IA, envoi WhatsApp, QR code personnel et contrôle d'entrée.",
  applicationName: "Madéwo",
  appleWebApp: {
    capable: true,
    title: "Madéwo",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Madéwo",
    title: "Madéwo — Je vais te marier",
    description:
      "Vos invitations, vos invités, votre grand jour. Tout au même endroit.",
    images: [
      {
        url: "/hero/hero-kente.jpg",
        width: 1536,
        height: 1024,
        alt: "Alliance glissée au doigt de la mariée",
      },
    ],
  },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#7A0F2B",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      data-theme="madewo"
      data-scroll-behavior="smooth"
      className={`${manrope.variable} ${cormorant.variable} ${greatVibes.variable} antialiased`}
    >
      <body className="min-h-svh bg-base-100 text-base-content">
        <PwaProvider>
          <MotionProvider>{children}</MotionProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
