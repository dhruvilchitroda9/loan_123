import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { SecurityProvider } from "@/contexts/SecurityContext";
import PWAInstallPrompt from "@/components/pwa/PWAInstallPrompt";

export const metadata: Metadata = {
  title: {
    default: "Money Mitra - Quick Loans | Personal, Business & Home Loans at Low Interest Rates",
    template: "%s | Money Mitra Financial Services"
  },
  description: "Get instant personal loans, business loans, home loans at lowest interest rates starting from 8% p.a. Quick approval in 59 minutes. Apply online for EMI calculator, flexible tenure & minimal documentation. Trusted by 5+ Lakh customers across India.",
  keywords: [
    "personal loan", "business loan", "home loan", "gold loan", "education loan", "vehicle loan",
    "instant loan approval", "low interest loan", "EMI calculator", "loan online India",
    "quick loan", "money mitra", "financial services", "lending platform", "loan against property",
    "small business loan", "startup loan", "mortgage loan", "personal finance", "credit solutions"
  ],
  authors: [{ name: "Money Mitra Financial Services" }],
  creator: "Money Mitra",
  publisher: "Money Mitra Financial Services Pvt. Ltd.",
  
  // PWA Configuration
  manifest: "/manifest.json",
  
  // Icons
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  
  // Apple specific
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Money Mitra",
  },
  
  // Microsoft
  formatDetection: {
    telephone: true,
    date: true,
    address: true,
    email: true,
  },
  
  // Open Graph
  openGraph: {
    type: "website",
    siteName: "Money Mitra Financial Services",
    title: "Money Mitra - Quick Loans | Personal, Business & Home Loans",
    description: "Get instant personal loans, business loans, home loans at lowest interest rates. Quick approval in 59 minutes. Apply online now!",
    url: "https://moneymitra.com",
    locale: "en_IN",
    images: [
      {
        url: "/icons/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "Money Mitra - Quick Loan Approval",
      },
    ],
  },
  
  // Twitter
  twitter: {
    card: "summary_large_image",
    site: "@moneymitra",
    title: "Money Mitra - Quick Loans at Lowest Interest Rates",
    description: "Get instant personal loans, business loans, home loans starting from 8% p.a. Quick approval in 59 minutes.",
    images: ["/icons/icon-512x512.png"],
  },
  
  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  
  // Verification
  verification: {
    google: "google-site-verification-code",
  },
  
  // Alternates
  alternates: {
    canonical: "https://moneymitra.com",
  },
  
  // Category
  category: "Financial Services",
  
  // Classification
  classification: "Loan & Financial Services",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#10b981" },
    { media: "(prefers-color-scheme: dark)", color: "#059669" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        {/* PWA Meta Tags */}
        <meta name="application-name" content="Money Mitra" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Money Mitra" />
        <meta name="msapplication-TileColor" content="#10b981" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        
        {/* Splash screens for iOS */}
        <link rel="apple-touch-startup-image" href="/icons/icon-512x512.png" />
      </head>
      <body>
        <AuthProvider>
          <SettingsProvider>
            <SecurityProvider>
              {children}
            </SecurityProvider>
          </SettingsProvider>
        </AuthProvider>
        <Toaster position="top-right" richColors closeButton />
        <PWAInstallPrompt />
      </body>
    </html>
  );
}
