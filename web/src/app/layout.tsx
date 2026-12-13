import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Web3Provider } from "@/components/providers/Web3Provider";
import { Header } from "@/components/layout/Header";

// El deck usa Aptos (no disponible en Google Fonts); Inter es la alternativa más cercana para la web
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Banco Tabula · Crédito 24/7 con fondo monetario tokenizado",
  description:
    "Demo del capstone MERGE: participaciones tokenizadas de un fondo monetario como colateral para un préstamo en euros 24/7 en Polygon.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${inter.variable} ${mono.variable} antialiased`}>
      <body className="font-sans">
        <Web3Provider>
          <Header />
          <main>{children}</main>
          <footer className="tabula-dark mt-16">
            <div className="tabula-line-wide !h-[3px] !rounded-none" />
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-white/70">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-banco-tabula-blanco.png" alt="Banco Tabula" className="h-6 w-auto" />
              <span className="max-w-2xl">
                Capstone MERGE Institute × Tritemius · Banco Tabula es una entidad ficticia. Demo en Polygon Amoy
                (testnet): los tokens no tienen valor.
              </span>
            </div>
          </footer>
        </Web3Provider>
      </body>
    </html>
  );
}
