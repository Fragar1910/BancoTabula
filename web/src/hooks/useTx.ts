"use client";

import { useState, useSyncExternalStore } from "react";
import { useWriteContract, usePublicClient, useChainId } from "wagmi";
import { toast } from "sonner";
import { txUrl } from "@/config/contracts";

type WriteArgs = Parameters<ReturnType<typeof useWriteContract>["writeContractAsync"]>[0];

export type TxRecord = { hash: `0x${string}`; label: string; chainId: number; at: number; status: "ok" | "error" };

// ---------- historial de transacciones (localStorage, compartido entre componentes) ----------
const KEY = "banco-tabula-txs";
const listeners = new Set<() => void>();
let cache: TxRecord[] | null = null;
const EMPTY: TxRecord[] = [];

function read(): TxRecord[] {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}

function write(list: TxRecord[]) {
  cache = list.slice(0, 30);
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export function clearTxHistory() {
  write([]);
}

export function useTxHistory(chainId?: number) {
  const all = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => EMPTY
  );
  return chainId ? all.filter((t) => t.chainId === chainId) : all;
}

/** Envía una transacción, espera la confirmación, la guarda en el historial y avisa con un toast. */
export function useTx(onDone?: () => void) {
  const { writeContractAsync } = useWriteContract();
  const client = usePublicClient();
  const chainId = useChainId();
  const [pending, setPending] = useState<string | null>(null);

  async function send(label: string, args: WriteArgs) {
    setPending(label);
    const id = toast.loading(`${label}: firma en tu billetera…`);
    let hash: `0x${string}` | undefined;
    try {
      hash = await writeContractAsync(args);
      toast.loading(`${label}: esperando confirmación…`, { id });
      const receipt = await client!.waitForTransactionReceipt({ hash });
      const ok = receipt.status === "success";
      write([{ hash, label, chainId, at: Date.now(), status: ok ? "ok" : "error" }, ...read()]);
      const url = txUrl(chainId, hash);
      (ok ? toast.success : toast.error)(label, {
        id,
        action: url ? { label: "Ver en el explorador", onClick: () => window.open(url, "_blank") } : undefined,
      });
      onDone?.();
      return ok;
    } catch (e) {
      const msg = (e as { shortMessage?: string; message?: string }).shortMessage ?? (e as Error).message;
      if (hash) write([{ hash, label, chainId, at: Date.now(), status: "error" }, ...read()]);
      toast.error(`${label}: ${msg}`, { id });
      return false;
    } finally {
      setPending(null);
    }
  }

  return { send, pending };
}
