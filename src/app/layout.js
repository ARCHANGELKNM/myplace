import { Geist, Geist_Mono } from "next/font/google";
import { KindeProvider } from "@kinde-oss/kinde-auth-nextjs";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Nestora — List vacant properties for landlords",
  description:
    "Nestora lets landlords add complete info about their vacant properties, shows them on Google Maps, with transparent and cheap plans from $19/month.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <KindeProvider>{children}</KindeProvider>
      </body>
    </html>
  );
}
