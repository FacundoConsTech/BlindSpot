"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Coins,
  Copy,
  CopyCheck,
  HandCoins,
  LoaderCircle,
  RefreshCw,
  Rotate3d,
  ShieldAlert,
  ShieldCheck,
  Undo2,
  Vault,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  CONTRATO,
  EXPLORADOR,
  hashDeFoto,
  resumen,
  type EtapaBoveda,
  type Movimiento,
  type TipoMovimiento,
} from "@/lib/boveda";
import { fechaLarga } from "@/lib/fechas";
import { ETIQUETA_PRUEBA, pruebaDeEtapa } from "@/lib/pruebas";

type Lectura =
  | { tipo: "cargando" }
  | { tipo: "error" }
  | { tipo: "ok"; etapas: EtapaBoveda[]; leida: Date };

const xlm = (n: number) => `${n.toLocaleString("es-AR", { maximumFractionDigits: 2 })} XLM`;
const corto = (texto: string, n = 4) => `${texto.slice(0, n)}…${texto.slice(-n)}`;
/** El contrato guarda segundos Unix; las fechas del boleto son de Argentina (UTC-3). */
const fechaArgentina = (iso: string) => new Date(Date.parse(iso) - 3 * 3600_000).toISOString().slice(0, 10);

function estadoDe(etapa: EtapaBoveda): { texto: string; clase: string } {
  switch (etapa.estado) {
    case "Liberado":
      return { texto: "Pagada a la constructora", clase: "bg-ok-bg text-ok" };
    case "Devuelto":
      return { texto: "Te la devolvieron", clase: "bg-vencido-bg text-vencido" };
    case "Fondeado":
      return etapa.liberado > 0
        ? { texto: "Pagada en parte", clase: "bg-pizarra-bg text-pizarra" }
        : { texto: "Retenida en la bóveda", clase: "bg-pizarra-bg text-pizarra" };
    default:
      return etapa.depositado > 0
        ? { texto: "Pagando en cuotas", clase: "bg-marron-bg text-marron" }
        : { texto: "Sin pagar", clase: "border border-line text-muted" };
  }
}

const MOVIMIENTO: Record<TipoMovimiento, { icono: LucideIcon; clase: string; destino: string }> = {
  deposito: { icono: ArrowDownToLine, clase: "bg-marron-bg text-marron", destino: "a la bóveda" },
  cuota: { icono: Coins, clase: "bg-marron-bg text-marron", destino: "a la bóveda" },
  parcial: { icono: Camera, clase: "bg-ok-bg text-ok", destino: "a la constructora" },
  liberacion: { icono: CheckCircle2, clase: "bg-ok-bg text-ok", destino: "a la constructora" },
  devolucion: { icono: Undo2, clase: "bg-vencido-bg text-vencido", destino: "a vos" },
};

function ChipPrueba({ id }: { id: number }) {
  const prueba = pruebaDeEtapa(id);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted">
      {prueba !== "recorrido" && <Camera className="size-3.5" aria-hidden="true" />}
      {prueba !== "camara" && <Rotate3d className="size-3.5" aria-hidden="true" />}
      {ETIQUETA_PRUEBA[prueba]}
    </span>
  );
}

function Barra({ etapa, alta = false }: { etapa: EtapaBoveda; alta?: boolean }) {
  const pct = (n: number) => `${Math.min(100, (n / etapa.monto) * 100)}%`;
  return (
    <div
      className={`flex overflow-hidden rounded-full bg-line ${alta ? "h-2.5" : "h-1.5"}`}
      aria-hidden="true"
    >
      <span className="bg-ok transition-[width] duration-500" style={{ width: pct(etapa.liberado) }} />
      <span
        className="bg-pizarra transition-[width] duration-500"
        style={{ width: pct(etapa.depositado - etapa.liberado) }}
      />
    </div>
  );
}

function Tarjeta({
  icono: Icono,
  clase,
  etiqueta,
  valor,
  detalle,
}: {
  icono: LucideIcon;
  clase: string;
  etiqueta: string;
  valor: string;
  detalle: string;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <span className={`flex size-9 items-center justify-center rounded-full ${clase}`}>
        <Icono className="size-[18px]" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-xs text-muted">{etiqueta}</p>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">{valor}</p>
        <p className="text-xs leading-relaxed text-muted">{detalle}</p>
      </div>
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h4 className="text-xs font-medium uppercase tracking-wide text-muted">{titulo}</h4>
      {children}
    </div>
  );
}

type Verificacion = "sin_verificar" | "calculando" | "coincide" | "no_coincide";

function FotoEvidencia({ fecha }: { fecha: string }) {
  const registrado = hashDeFoto(fecha);
  const [estado, setEstado] = useState<Verificacion>("sin_verificar");
  const [calculado, setCalculado] = useState<string | null>(null);

  async function verificar() {
    setEstado("calculando");
    try {
      const foto = await fetch(`/obra/${fecha}.jpeg`).then((r) => r.arrayBuffer());
      const digest = await crypto.subtle.digest("SHA-256", foto);
      const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
      setCalculado(hex);
      setEstado(hex === registrado ? "coincide" : "no_coincide");
    } catch {
      setEstado("no_coincide");
    }
  }

  return (
    <figure className="flex flex-col overflow-hidden rounded-xl border border-line bg-subtle xl:flex-row">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/obra/${fecha}.jpeg`}
        alt={`Foto de la cámara del ${fechaLarga(fecha)}`}
        className="aspect-[4/3] w-full object-cover xl:w-48 xl:shrink-0"
      />
      <figcaption className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Foto de la cámara · {fechaLarga(fecha)}</p>
          {registrado && (
            <p className="text-xs text-muted">
              Huella registrada en Stellar{" "}
              <code className="font-mono text-fg/80" title={registrado}>
                {corto(registrado, 6)}
              </code>
            </p>
          )}
        </div>

        {estado === "coincide" && (
          <p className="flex items-start gap-2 rounded-lg bg-ok-bg px-3 py-2 text-xs text-ok" role="status">
            <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden="true" />
            <span>Coincide: es la misma foto que quedó registrada en Stellar. Nadie la cambió.</span>
          </p>
        )}
        {estado === "no_coincide" && (
          <p className="flex items-start gap-2 rounded-lg bg-vencido-bg px-3 py-2 text-xs text-vencido" role="status">
            <ShieldAlert className="mt-px size-4 shrink-0" aria-hidden="true" />
            <span>
              {calculado
                ? `No coincide: esta foto da ${corto(calculado, 6)}.`
                : "No pudimos descargar la foto para verificarla."}
            </span>
          </p>
        )}

        {estado !== "coincide" && (
          <button
            type="button"
            onClick={verificar}
            disabled={estado === "calculando" || !registrado}
            className="inline-flex h-9 items-center gap-2 self-start whitespace-nowrap rounded-md border border-line bg-surface px-3 text-sm font-medium transition-colors hover:bg-subtle disabled:opacity-60"
          >
            {estado === "calculando" ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-4" aria-hidden="true" />
            )}
            {estado === "calculando" ? "Calculando…" : "Verificar huella"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

function FilaMovimiento({ m }: { m: Movimiento }) {
  const { icono: Icono, clase, destino } = MOVIMIENTO[m.tipo];
  return (
    <li className="flex items-start gap-3">
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${clase}`}>
        <Icono className="size-4" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm leading-snug">{m.texto}</p>
        <p className="text-xs text-muted">
          <span className="font-medium text-fg tabular-nums">{xlm(m.monto)}</span> {destino}
          {m.foto && ` · foto del ${fechaLarga(m.foto)}`}
        </p>
      </div>
      <a
        href={`${EXPLORADOR}/tx/${m.tx}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-line px-2 py-1 font-mono text-xs text-muted transition-colors hover:bg-subtle hover:text-fg"
        aria-label={`Ver la transacción en el explorador: ${m.texto}`}
      >
        {corto(m.tx)}
        <ArrowUpRight className="size-3" aria-hidden="true" />
      </a>
    </li>
  );
}

function Detalle({ etapa }: { etapa: EtapaBoveda }) {
  const { texto, clase } = estadoDe(etapa);
  const fotos = etapa.movimientos.flatMap((m) => (m.foto ? [m.foto] : []));
  const retenido = etapa.depositado - etapa.liberado;
  const falta = etapa.estado === "Devuelto" ? 0 : etapa.monto - etapa.depositado;

  return (
    <article className="flex flex-col gap-7 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs text-muted">Etapa {etapa.id + 1}</p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h3 className="text-xl font-medium tracking-tight">{etapa.nombre}</h3>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${clase}`}>{texto}</span>
        </div>
        <p className="text-sm text-muted tabular-nums">
          {xlm(etapa.monto)} · vence el {fechaLarga(fechaArgentina(etapa.vence))}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          Se confirma con <ChipPrueba id={etapa.id} />
        </p>
      </header>

      {etapa.estado === "Devuelto" ? (
        <p className="flex items-start gap-2 rounded-xl bg-vencido-bg px-4 py-3 text-sm text-vencido">
          <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {pruebaDeEtapa(etapa.id) === "recorrido"
            ? "La etapa venció sin un recorrido 360 que la mostrara terminada: lo que habías depositado volvió a tu billetera."
            : "La etapa venció y la cámara nunca la vio terminada: lo que habías depositado volvió a tu billetera."}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <Barra etapa={etapa} alta />
          <dl className="grid grid-cols-3 gap-3 text-sm tabular-nums">
            <div className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-2 rounded-full bg-ok" aria-hidden="true" /> Liberado
              </dt>
              <dd className="font-semibold">{xlm(etapa.liberado)}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-2 rounded-full bg-pizarra" aria-hidden="true" /> Retenido
              </dt>
              <dd className="font-semibold">{xlm(retenido)}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-2 rounded-full bg-line ring-1 ring-muted/30" aria-hidden="true" /> Falta pagar
              </dt>
              <dd className="font-semibold">{xlm(falta)}</dd>
            </div>
          </dl>
        </div>
      )}

      {etapa.movimientos.length > 0 && (
        <Seccion titulo="Movimientos">
          <ol className="flex flex-col gap-4">
            {etapa.movimientos.map((m) => (
              <FilaMovimiento key={m.tx} m={m} />
            ))}
          </ol>
        </Seccion>
      )}

      {fotos.length > 0 && (
        <Seccion titulo={fotos.length > 1 ? "Fotos que liberaron la plata" : "Foto que liberó la plata"}>
          <div className="flex flex-col gap-3">
            {fotos.map((fecha) => (
              <FotoEvidencia key={fecha} fecha={fecha} />
            ))}
          </div>
        </Seccion>
      )}
    </article>
  );
}

function Contrato({ leida, actualizando, onActualizar }: { leida?: Date; actualizando: boolean; onActualizar: () => void }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(CONTRATO);
    } catch {
      // Sin permiso de portapapeles (iframe, http): copia con un campo temporal.
      const campo = document.createElement("textarea");
      campo.value = CONTRATO;
      campo.setAttribute("readonly", "");
      campo.style.position = "fixed";
      campo.style.opacity = "0";
      document.body.appendChild(campo);
      campo.select();
      const ok = document.execCommand("copy");
      campo.remove();
      if (!ok) return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-subtle text-fg">
          <Vault className="size-[18px]" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-sm font-medium">Contrato en Stellar testnet</p>
          <p className="truncate font-mono text-xs text-muted" title={CONTRATO}>
            {corto(CONTRATO, 8)}
          </p>
          {leida && (
            <p className="text-xs text-muted">
              Leído a las {leida.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copiar}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-line px-3 text-sm font-medium transition-colors hover:bg-subtle"
        >
          {copiado ? <CopyCheck className="size-4 text-ok" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copiado ? "Copiado" : "Copiar"}
        </button>
        <a
          href={`${EXPLORADOR}/contract/${CONTRATO}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-2 rounded-md border border-line px-3 text-sm font-medium transition-colors hover:bg-subtle"
        >
          Explorador
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={onActualizar}
          disabled={actualizando}
          className="inline-flex h-9 items-center gap-2 rounded-md bg-marron px-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <RefreshCw className={`size-4 ${actualizando ? "animate-spin" : ""}`} aria-hidden="true" />
          Actualizar
        </button>
      </div>
    </section>
  );
}

export function Boveda() {
  const [lectura, setLectura] = useState<Lectura>({ tipo: "cargando" });
  const [actualizando, setActualizando] = useState(false);
  const [elegida, elegir] = useState(0);
  const detalleRef = useRef<HTMLDivElement>(null);

  const leer = useCallback(async () => {
    setActualizando(true);
    try {
      const r = await fetch("/api/boveda", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const d = (await r.json()) as { etapas: EtapaBoveda[] };
      setLectura({ tipo: "ok", etapas: d.etapas, leida: new Date() });
    } catch {
      setLectura((previa) => (previa.tipo === "ok" ? previa : { tipo: "error" }));
    } finally {
      setActualizando(false);
    }
  }, []);

  useEffect(() => {
    // Lectura inicial del contrato: el estado se actualiza cuando responde el RPC.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void leer();
  }, [leer]);

  function verEtapa(id: number) {
    elegir(id);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ block: "start" }));
    }
  }

  const etapas = lectura.tipo === "ok" ? lectura.etapas : [];
  const totales = resumen(etapas);
  const etapa = etapas[elegida] ?? etapas[0];

  return (
    <div className="flex flex-col gap-10" aria-busy={lectura.tipo === "cargando"}>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex max-w-2xl flex-col gap-2">
          <p className="text-sm text-muted">Mi inversión</p>
          <h1 className="text-3xl font-medium tracking-tight">Bóveda</h1>
          <p className="text-sm leading-relaxed text-muted">
            El pago de cada etapa queda guardado en un contrato de Stellar. Pasa a la constructora solo cuando la
            cámara fija o el recorrido 360 confirman el avance; si la etapa vence sin prueba, vuelve a vos.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium sm:self-auto">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-ok" />
          </span>
          En vivo · Stellar testnet
        </span>
      </header>

      {lectura.tipo === "error" ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-5">
          <p className="text-sm">No pudimos leer el contrato en Stellar ahora.</p>
          <button
            type="button"
            onClick={() => void leer()}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-marron px-3 text-sm font-semibold text-white"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {lectura.tipo === "cargando" ? (
              Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-36 animate-pulse rounded-xl border border-line bg-subtle" />
              ))
            ) : (
              <>
                <Tarjeta
                  icono={HandCoins}
                  clase="bg-ok-bg text-ok"
                  etiqueta="Pagado a la constructora"
                  valor={xlm(totales.pagado)}
                  detalle="Liberado con fotos de la cámara"
                />
                <Tarjeta
                  icono={Vault}
                  clase="bg-pizarra-bg text-pizarra"
                  etiqueta="Retenido en la bóveda"
                  valor={xlm(totales.retenido)}
                  detalle="Espera que se confirme el avance"
                />
                <Tarjeta
                  icono={Coins}
                  clase="bg-marron-bg text-marron"
                  etiqueta="Falta pagar"
                  valor={xlm(totales.faltaPagar)}
                  detalle="De las etapas que siguen vigentes"
                />
                <Tarjeta
                  icono={Undo2}
                  clase="bg-vencido-bg text-vencido"
                  etiqueta="Devuelto a vos"
                  valor={xlm(totales.devuelto)}
                  detalle="Etapas vencidas sin prueba"
                />
              </>
            )}
          </section>

          <section className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold">Etapas del boleto</h2>
                <p className="text-sm text-muted">Tocá una para ver sus movimientos y la foto que la liberó.</p>
              </div>
              <ul className="flex flex-col gap-2.5">
                {lectura.tipo === "cargando"
                  ? Array.from({ length: 3 }, (_, i) => (
                      <li key={i} className="h-24 animate-pulse rounded-xl border border-line bg-subtle" />
                    ))
                  : etapas.map((e) => {
                      const { texto, clase } = estadoDe(e);
                      const activa = e.id === etapa?.id;
                      return (
                        <li key={e.id}>
                          <button
                            type="button"
                            onClick={() => verEtapa(e.id)}
                            aria-pressed={activa}
                            className={`flex w-full flex-col gap-3 rounded-xl border p-4 text-left transition-colors ${
                              activa
                                ? "border-marron bg-marron-bg shadow-[inset_3px_0_0_var(--marron)]"
                                : "border-line bg-surface hover:bg-subtle"
                            }`}
                          >
                            <div className="flex w-full items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                    activa ? "bg-marron text-white" : "bg-subtle text-muted"
                                  }`}
                                >
                                  {e.id + 1}
                                </span>
                                <span className="text-sm font-medium leading-snug">{e.nombre}</span>
                              </div>
                              <span className="shrink-0 text-sm font-semibold tabular-nums">{xlm(e.monto)}</span>
                            </div>
                            <Barra etapa={e} />
                            <div className="flex w-full flex-wrap items-center justify-between gap-2">
                              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${clase}`}>{texto}</span>
                              <ChipPrueba id={e.id} />
                            </div>
                          </button>
                        </li>
                      );
                    })}
              </ul>
            </div>

            <div ref={detalleRef} className="scroll-mt-20">
              {etapa ? (
                <Detalle key={etapa.id} etapa={etapa} />
              ) : (
                <div className="h-96 animate-pulse rounded-2xl border border-line bg-subtle" />
              )}
            </div>
          </section>
        </>
      )}

      <Contrato
        leida={lectura.tipo === "ok" ? lectura.leida : undefined}
        actualizando={actualizando}
        onActualizar={() => void leer()}
      />
    </div>
  );
}
