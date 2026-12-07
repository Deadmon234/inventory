import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// Charge les polices et expose leurs variables aux styles globaux.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Métadonnées partagées par toutes les routes de l’application.
export const metadata: Metadata = {
  title: "PEEX Inventory",
  description: "Gestion et suivi du patrimoine matériel de PEEX Exchange",
};

// Définit le document HTML racine et transmet aux pages leur contenu.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
