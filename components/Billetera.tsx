"use client";

import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { getAddress, getNetwork, isAllowed, isConnected, requestAccess } from "@stellar/freighter-api";

const HORIZON = "https://horizon-testnet.stellar.org";

type Estado =
  | { tipo: "desconectada" }
  | { tipo: "conectando" }
  | { tipo: "sin-freighter" }
  | { tipo: "otra-red"; red: string }
  | { tipo: "conectada"; direccion: string; saldo: number | null }
  | { tipo: "error"; mensaje: string };

// Saldo en XLM de testnet; null si la cuenta todavía no existe en la red.
async function saldoXlm(direccion: string): Promise<number | null> {
  const respuesta = await fetch(`${HORIZON}/accounts/${direccion}`);
  if (respuesta.status === 404) return null;
  const cuenta: { balances: { asset_type: string; balance: string }[] } = await respuesta.json();
  const nativo = cuenta.balances.find((b) => b.asset_type === "native");
  return nativo ? Number(nativo.balance) : 0;
}

async function leerBilletera(pedirPermiso: boolean): Promise<Estado> {
  const { isConnected: instalada } = await isConnected();
  if (!instalada) return { tipo: "sin-freighter" };

  const { address, error } = pedirPermiso ? await requestAccess() : await getAddress();
  if (error) return { tipo: "error", mensaje: error.message };
  if (!address) return { tipo: "desconectada" };

  const { network } = await getNetwork();
  if (network !== "TESTNET") return { tipo: "otra-red", red: network };

  return { tipo: "conectada", direccion: address, saldo: await saldoXlm(address) };
}

const corta = (direccion: string) => `${direccion.slice(0, 4)}…${direccion.slice(-4)}`;
const xlm = (saldo: number) => saldo.toLocaleString("es-AR", { maximumFractionDigits: 2 });

export function Billetera() {
  const [estado, setEstado] = useState<Estado>({ tipo: "desconectada" });

  // Si la persona ya le dio permiso a la app, se reconecta sola al abrirla.
  useEffect(() => {
    let vigente = true;
    (async () => {
      const { isAllowed: permitida } = await isAllowed();
      if (!permitida) return;
      const leido = await leerBilletera(false);
      if (vigente) setEstado(leido);
    })().catch(() => {});
    return () => {
      vigente = false;
    };
  }, []);

  async function conectar() {
    setEstado({ tipo: "conectando" });
    setEstado(await leerBilletera(true).catch((e: Error) => ({ tipo: "error", mensaje: e.message }) as Estado));
  }

  async function cargarXlmDePrueba(direccion: string) {
    await fetch(`https://friendbot.stellar.org/?addr=${direccion}`);
    setEstado({ tipo: "conectada", direccion, saldo: await saldoXlm(direccion) });
  }

  if (estado.tipo === "conectada") {
    return (
      <div
        className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm"
        title={`Billetera conectada (testnet): ${estado.direccion}`}
      >
        <span className="size-2 rounded-full bg-emerald-600" aria-hidden="true" />
        <span className="font-mono text-xs">{corta(estado.direccion)}</span>
        {estado.saldo === null ? (
          <button
            type="button"
            onClick={() => cargarXlmDePrueba(estado.direccion)}
            className="hidden text-xs font-medium text-marron underline-offset-2 hover:underline sm:inline"
          >
            Cargar XLM de prueba
          </button>
        ) : (
          <span className="hidden text-xs text-muted tabular-nums sm:inline">{xlm(estado.saldo)} XLM</span>
        )}
      </div>
    );
  }

  const aviso =
    estado.tipo === "sin-freighter"
      ? "Instalá Freighter (freighter.app) para conectar tu billetera."
      : estado.tipo === "otra-red"
        ? `Freighter está en ${estado.red}: pasala a Testnet.`
        : estado.tipo === "error"
          ? estado.mensaje
          : undefined;

  return (
    <button
      type="button"
      onClick={conectar}
      disabled={estado.tipo === "conectando"}
      title={aviso ?? "Conectá tu billetera Freighter (testnet)"}
      className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm font-medium transition-colors hover:bg-subtle disabled:opacity-60"
    >
      <Wallet className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">
        {estado.tipo === "conectando" ? "Conectando…" : aviso ? "Revisá tu billetera" : "Conectar billetera"}
      </span>
    </button>
  );
}
