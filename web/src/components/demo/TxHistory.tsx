"use client";

import { useState } from "react";
import { Copy, ExternalLink, ScanSearch, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTxHistory, clearTxHistory } from "@/hooks/useTx";
import { CONTRACTS, addressUrl, txUrl } from "@/config/contracts";
import { shortAddr } from "@/lib/utils";

const CONTRACT_LINKS: [string, string][] = [
  ["Pool de crédito", CONTRACTS.lendingPool],
  ["Token BTMF", CONTRACTS.fundToken],
  ["EURd", CONTRACTS.eurToken],
  ["Oráculo NAV", CONTRACTS.navOracle],
  ["Whitelist KYC", CONTRACTS.identityRegistry],
];

/** Lista de transacciones de la demo con enlace al explorador de bloques (Polygonscan en Amoy). */
export function TxHistory({ chainId, account }: { chainId: number; account?: string }) {
  const txs = useTxHistory(chainId);
  const [showContracts, setShowContracts] = useState(false);
  const hasExplorer = Boolean(txUrl(chainId, "0x"));
  const accountUrl = account ? addressUrl(chainId, account) : undefined;

  const copy = (h: string) => {
    navigator.clipboard.writeText(h);
    toast.success("Hash copiado");
  };

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <ScanSearch size={16} /> Transacciones de la demo
        </CardTitle>
        <div className="flex gap-2">
          {accountUrl && (
            <Button size="sm" variant="outline" onClick={() => window.open(accountUrl, "_blank")}>
              <ExternalLink size={14} /> Mi cuenta en Polygonscan
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setShowContracts((v) => !v)}>
            Contratos
          </Button>
          {txs.length > 0 && (
            <Button size="sm" variant="ghost" onClick={clearTxHistory} title="Vaciar historial">
              <Trash2 size={14} />
            </Button>
          )}
        </div>
      </div>

      {!hasExplorer && (
        <p className="text-xs text-[var(--muted)]">
          Red local (Anvil): no hay explorador. Copia el hash y consúltalo con{" "}
          <code>cast tx &lt;hash&gt; --rpc-url http://127.0.0.1:8545</code>.
        </p>
      )}

      {showContracts && (
        <ul className="space-y-1 rounded-lg bg-[var(--soft)] p-3 text-xs">
          {CONTRACT_LINKS.map(([name, addr]) => {
            const url = addressUrl(chainId, addr);
            return (
              <li key={name} className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">{name}</span>
                {url ? (
                  <a className="font-mono text-[var(--brand)] hover:underline" href={url} target="_blank" rel="noreferrer">
                    {shortAddr(addr)} ↗
                  </a>
                ) : (
                  <button className="font-mono text-[var(--ink-soft)]" onClick={() => copy(addr)}>{shortAddr(addr)}</button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {txs.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Aún no hay transacciones. Cada operación aparecerá aquí con su enlace.</p>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-auto">
          {txs.map((t) => {
            const url = txUrl(t.chainId, t.hash);
            return (
              <li key={t.hash} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={t.status === "ok" ? "text-emerald-600" : "text-red-600"}>●</span>
                    <span className="truncate">{t.label}</span>
                  </div>
                  <div className="font-mono text-xs text-[var(--muted)]">
                    {shortAddr(t.hash)} · {new Date(t.at).toLocaleTimeString("es-ES")}
                  </div>
                </div>
                {url ? (
                  <a href={url} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-xs text-[var(--brand)] hover:underline">
                    Ver <ExternalLink size={12} />
                  </a>
                ) : (
                  <button onClick={() => copy(t.hash)} className="flex shrink-0 items-center gap-1 text-xs text-[var(--ink-soft)] hover:text-[var(--ink)]">
                    <Copy size={12} /> Hash
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
