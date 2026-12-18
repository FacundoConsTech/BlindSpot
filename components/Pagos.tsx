"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import datos from "@/data/boveda.json";
import type { EtapaBoveda } from "@/lib/boveda";
import { fechaLarga } from "@/lib/fechas";

const EXPLORADOR = "https://stellar.expert/explorer/testnet";
const CONTRATO = datos.contrato;

type Lectura = { tipo: "cargando" } | { tipo: "error" } | { tipo: "ok"; etapas: EtapaBoveda[] };

const xlm = (n: number) => `${n.toLocaleString("es-AR", { maximumFractionDigits: 2 })} XLM`;
const corto = (texto: string) => `${texto.slice(0, 4)}…${texto.slice(-4)}`;
/** El contrato guarda segundos Unix; las fechas del boleto son de Argentina (UTC-3). */
const fechaArgentina = (iso: string) => new Date(Date.parse(iso) - 3 * 3600_000).toISOString().slice(0, 10);

function estado(etapa: EtapaBoveda): { texto: string; clase: string } {
  switch (etapa.estado) {
    case "Liberado":
      return { texto: "Pagada a la constructora", clase: "bg-ok-bg text-ok" };
    case "Devuelto":
      return { texto: "Te la devolvieron", clase: "bg-vencido-bg text-vencido" };
    case "Fondeado":
      return { texto: "Retenida en la bóveda", clase: "bg-pizarra-bg text-pizarra" };
    default:
      return etapa.depositado > 0
        ? { texto: "Pagando en cuotas", clase: "bg-marron-bg text-marron" }
        : { texto: "Sin pagar", clase: "border border-line text-muted" };
  }
}

function Barra({ etapa }: { etapa: EtapaBoveda }) {
  const pct = (n: number) => `${Math.min(100, (n / etapa.monto) * 100)}%`;
  const retenido = etapa.depositado - etapa.liberado;
  return (
    <div className="mt-3 flex flex-col gap-1.5">
      <div className="flex h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <span className="bg-ok" style={{ width: pct(etapa.liberado) }} />
        <span className="bg-pizarra" style={{ width: pct(retenido) }} />
      </div>
      <p className="flex flex-wrap gap-x-3 text-xs tabular-nums text-muted">
        {etapa.liberado > 0 && <span><span className="text-ok">●</span> Liberado {xlm(etapa.liberado)}</span>}
        {retenido > 0 && <span><span className="text-pizarra">●</span> Retenido {xlm(retenido)}</span>}
        {etapa.monto - etapa.depositado > 0 && <span>Falta pagar {xlm(etapa.monto - etapa.depositado)}</span>}
      </p>
    </div>
  );
}

export function Pagos({ onVerFoto }: { onVerFoto?: (fecha: string) => void }) {
  const [lectura, setLectura] = useState<Lectura>({ tipo: "cargando" });

  useEffect(() => {
    let vigente = true;
    fetch("/api/boveda")
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((d: { etapas: EtapaBoveda[] }) => vigente && setLectura({ tipo: "ok", etapas: d.etapas }))
      .catch(() => vigente && setLectura({ tipo: "error" }));
    return () => {
      vigente = false;
    };
  }, []);

  return (
    <section className="flex min-w-0 flex-col gap-4" aria-busy={lectura.tipo === "cargando"}>
      <div>
        <h2 className="text-base font-semibold">Pagos en Stellar</h2>
        <p className="text-sm text-muted">
          El pago de cada etapa queda retenido en un contrato. Pasa a la constructora solo cuando la cámara
          confirma el avance; si la etapa vence sin avance, vuelve a vos.
        </p>
      </div>

      {lectura.tipo === "cargando" && (
        <p className="rounded-xl border border-line bg-surface px-4 py-6 text-sm text-muted">
          Leyendo el contrato en Stellar…
        </p>
      )}

      {lectura.tipo === "error" && (
        <p className="rounded-xl border border-line bg-surface px-4 py-6 text-sm text-muted">
          No pudimos leer el contrato ahora.{" "}
          <a className="font-medium text-fg underline underline-offset-4" href={`${EXPLORADOR}/contract/${CONTRATO}`} target="_blank" rel="noreferrer">
            Miralo en el explorador
          </a>
          .
        </p>
      )}

      {lectura.tipo === "ok" && (
        <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {lectura.etapas.map((etapa) => {
            const { texto, clase } = estado(etapa);
            return (
              <li key={etapa.id} className="px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <h3 className="text-sm font-medium leading-snug">{etapa.nombre}</h3>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${clase}`}>{texto}</span>
                </div>
                <p className="mt-1 text-xs tabular-nums text-muted">
                  {xlm(etapa.monto)} · vence {fechaLarga(fechaArgentina(etapa.vence))}
                </p>
                {etapa.estado !== "Devuelto" && <Barra etapa={etapa} />}

                {etapa.evidencia && (
                  <p className="mt-3 text-xs text-muted">
                    Liberado con la foto de la cámara
                    {etapa.fotoEvidencia ? ` del ${fechaLarga(etapa.fotoEvidencia)}` : ""} · huella{" "}
                    <code className="font-mono text-fg/80" title={etapa.evidencia}>{corto(etapa.evidencia)}</code>
                    {etapa.fotoEvidencia && onVerFoto && (
                      <>
                        {" · "}
                        <button
                          type="button"
                          onClick={() => onVerFoto(etapa.fotoEvidencia!)}
                          className="font-medium text-fg underline underline-offset-4"
                        >
                          Ver foto
                        </button>
                      </>
                    )}
                  </p>
                )}

                {etapa.movimientos.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-1.5">
                    {etapa.movimientos.map((m) => (
                      <li key={m.tx} className="flex items-baseline justify-between gap-3 text-xs">
                        <span>{m.texto}</span>
                        <a
                          href={`${EXPLORADOR}/tx/${m.tx}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-0.5 font-medium text-muted hover:text-fg"
                          aria-label={`Ver la transacción: ${m.texto}`}
                        >
                          {corto(m.tx)}
                          <ArrowUpRight className="size-3" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <p className="text-xs text-muted">
        Datos en vivo de Stellar testnet · contrato{" "}
        <a
          className="inline-flex items-center gap-0.5 font-mono underline underline-offset-4 hover:text-fg"
          href={`${EXPLORADOR}/contract/${CONTRATO}`}
          target="_blank"
          rel="noreferrer"
        >
          {corto(CONTRATO)}
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </a>
      </p>
    </section>
  );
}
