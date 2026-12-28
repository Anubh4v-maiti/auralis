import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { LikesProvider } from "@/components/LikesProvider";
import Background from "@/components/Background";
import BottomNav from "@/components/BottomNav";
import MobileHeader from "@/components/MobileHeader";
import PageTransition from "@/components/PageTransition";
import PlayerBar from "@/components/PlayerBar";
import SetupNotice from "@/components/SetupNotice";
import Sidebar from "@/components/Sidebar";
import { ToastProvider } from "@/components/Toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "Auralis — your sound, beautifully.",
    template: "%s · Auralis",
  },
  description:
    "Search millions of tracks, build playlists, upload your own MP3s and listen in a player that feels alive. Auralis is your personal music universe.",
  applicationName: "Auralis",
};

export const viewport: Viewport = {
  themeColor: "#f4efe4",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-dvh bg-paper text-ink">
        <ToastProvider>
          <AuthProvider>
            <LikesProvider>
              <Background />
              <Sidebar />
              <MobileHeader />
              <div className="relative z-10 md:pl-64">
                <main className="mx-auto w-full max-w-6xl px-4 pb-52 pt-4 sm:px-6 md:pb-40 md:pt-8">
                  <SetupNotice />
                  <PageTransition>{children}</PageTransition>
                </main>
              </div>
              <PlayerBar />
              <BottomNav />
            </LikesProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
