
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import Providers from "./providers.jsx";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Woyinetibeb Pharmacy",
  description: "Woyinetibeb Pharmacy management portal",
  icons: {
    icon: "/pharmacy-favicon",
    shortcut: "/pharmacy-favicon",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
