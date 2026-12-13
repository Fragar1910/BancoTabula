"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/demo", label: "Demo" },
  { href: "/arquitectura", label: "Arquitectura" },
];

export function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center" aria-label="Banco Tabula, inicio">
          <Image src="/brand/logo-banco-tabula.png" alt="Banco Tabula" width={190} height={26} priority className="h-[26px] w-auto" />
        </Link>
        <nav className="hidden gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--soft-2)]",
                path === n.href && "text-[var(--purple)]"
              )}
            >
              {n.label}
              {path === n.href && <span className="mt-1 block h-[2px] rounded-full bg-[image:var(--grad)]" />}
            </Link>
          ))}
          {/* Dashboard SDD: HTML estático en public/sdd (no es una ruta de Next) */}
          <a
            href="/sdd/index.html"
            className="rounded-md px-3 py-2 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--soft-2)]"
          >
            Dashboard
          </a>
        </nav>
        <ConnectButton chainStatus="icon" showBalance={false} accountStatus={{ smallScreen: "avatar", largeScreen: "address" }} />
      </div>
      <div className="tabula-line-wide !h-[2px] !rounded-none" />
    </header>
  );
}
