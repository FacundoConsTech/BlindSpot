"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { CalendarClock, Check, ChevronLeft, ChevronRight, Info, RotateCcw, RotateCw, UserCheck } from "lucide-react";
import { fechaLarga } from "@/lib/fechas";
import { PROXIMOS, PUNTOS, type Punto } from "@/lib/recorrido";
import { Ambiente } from "./Ambiente";
import { Bloque } from "./Bloque";

/** Grados que entran, más o menos, en el ancho del visor. */
const CAMPO = 100;
const BOTON =
  "flex size-8 items-center justify-center rounded-md border border-line hover:bg-subtle disabled:opacity-40 disabled:hover:bg-transparent";

function Visor({ punto, onGirar }: { punto: Punto; onGirar: (yaw: number, pitch: number) => void }) {
  const mirada = useRef({ yaw: punto.inicio, pitch: 0 });
  const arrastre = useRef<{ x: number; y: number } | null>(null);
  const cuadro = useRef(0);

  const mirar = useCallback(
    (yaw: number, pitch: number) => {
      mirada.current = { yaw, pitch: Math.max(-65, Math.min(65, pitch)) };
      onGirar(mirada.current.yaw, mirada.current.pitch);
    },
    [onGirar],
  );

  const animar = useCallback(
    (hasta: number, ms: number) => {
      cancelAnimationFrame(cuadro.current);
      const { yaw: desde, pitch } = mirada.current;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        mirar(hasta, pitch);
        return;
      }
      const inicio = performance.now();
      const paso = (ahora: number) => {
        const t = Math.min(1, Math.max(0, (ahora - inicio) / ms));
        mirar(desde + (hasta - desde) * (1 - (1 - t) ** 3), pitch);
        if (t < 1) cuadro.current = requestAnimationFrame(paso);
      };
      cuadro.current = requestAnimationFrame(paso);
    },
    [mirar],
  );

  useEffect(() => {
    // Al llegar a un punto la vista gira un poco, para que se note que se puede mirar alrededor.
    mirar(punto.inicio - 45, 0);
    animar(punto.inicio, 1600);
    return () => cancelAnimationFrame(cuadro.current);
  }, [punto, mirar, animar]);

  function tomar(e: PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    cancelAnimationFrame(cuadro.current);
    arrastre.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    if (!arrastre.current) return;
    const porPixel = CAMPO / e.currentTarget.clientWidth;
    const { yaw, pitch } = mirada.current;
    mirar(yaw - (e.clientX - arrastre.current.x) * porPixel, pitch + (e.clientY - arrastre.current.y) * porPixel);
    arrastre.current = { x: e.clientX, y: e.clientY };
  }

  function soltar() {
    arrastre.current = null;
  }

  function tecla(e: KeyboardEvent<HTMLDivElement>) {
    const { yaw, pitch } = mirada.current;
    if (e.key === "ArrowLeft") animar(yaw - 30, 300);
    else if (e.key === "ArrowRight") animar(yaw + 30, 300);
    else if (e.key === "ArrowUp") mirar(yaw, pitch + 10);
    else if (e.key === "ArrowDown") mirar(yaw, pitch - 10);
    else return;
    e.preventDefault();
  }

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={`Vista 360 de ${punto.nombre}. Arrastrá o usá las flechas para mirar alrededor.`}
      onPointerDown={tomar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onKeyDown={tecla}
      className="relative aspect-[4/3] cursor-grab touch-pan-y select-none overflow-hidden rounded-xl border border-line bg-fg [container-type:inline-size] active:cursor-grabbing sm:aspect-[16/10]"
    >
      <Ambiente punto={punto} />
      <p className="absolute left-3 top-3 rounded bg-marron px-2 py-1 text-xs font-medium text-white">
        Dibujo de ejemplo
      </p>
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-xs font-medium text-white">
        <span className="rounded bg-black/60 px-2 py-1 backdrop-blur">{punto.nombre}</span>
        <span className="hidden rounded bg-black/60 px-2 py-1 backdrop-blur sm:inline">
          Arrastrá para mirar alrededor
        </span>
        <span className="flex gap-1">
          {(
            [
              { etiqueta: "Girar a la izquierda", grados: -45, Icono: RotateCcw },
              { etiqueta: "Girar a la derecha", grados: 45, Icono: RotateCw },
            ] as const
          ).map(({ etiqueta, grados, Icono }) => (
            <button
              key={etiqueta}
              type="button"
              aria-label={etiqueta}
              onClick={() => animar(mirada.current.yaw + grados, 450)}
              className="flex size-8 items-center justify-center rounded-md bg-black/60 backdrop-blur transition-colors hover:bg-black/80"
            >
              <Icono className="size-4" aria-hidden="true" />
            </button>
          ))}
        </span>
      </div>
    </div>
  );
}

function Planta({ actual, onElegir }: { actual: number; onElegir: (i: number) => void }) {
  const punto = PUNTOS[actual];
  return (
    <div className="relative aspect-[308/208] w-full">
      <svg viewBox="-4 -4 308 208" className="absolute inset-0 size-full" aria-hidden="true">
        <path
          d="M95 200 H0 V0 H300 V200 H130 M120 0 V40 M120 70 V110 M0 110 H35 M60 110 H85 M108 110 H200 M250 110 H300 M75 110 V200 M150 110 V135 M150 185 V200"
          fill="none"
          stroke="var(--fg)"
          strokeWidth={4}
        />
        <path d="M35 0 H90 M190 0 H260 M300 135 V175 M25 200 H50" stroke="var(--surface)" strokeWidth={2} />
        <polyline
          points={PUNTOS.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="none"
          stroke="var(--marron)"
          strokeWidth={1.5}
          strokeDasharray="4 4"
          opacity={0.6}
        />
        <path
          d={`M${punto.x} ${punto.y} l-34 -40 a52 52 0 0 1 68 0 Z`}
          fill="var(--marron)"
          opacity={0.22}
          style={{ transform: "rotate(var(--yaw, 0deg))", transformOrigin: `${punto.x}px ${punto.y}px` }}
        />
      </svg>
      {PUNTOS.map((p, i) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={i === actual}
          aria-label={`Ir al punto ${i + 1}: ${p.nombre}`}
          title={p.nombre}
          onClick={() => onElegir(i)}
          style={{ left: `${((p.x + 4) / 308) * 100}%`, top: `${((p.y + 4) / 208) * 100}%` }}
          className="absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-marron bg-surface text-xs font-semibold text-marron transition-colors hover:bg-subtle aria-pressed:bg-marron aria-pressed:text-white"
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}

export function Recorrido360() {
  const [indice, setIndice] = useState(1);
  const raiz = useRef<HTMLDivElement>(null);
  const punto = PUNTOS[indice];

  // El visor y la planta comparten la mirada por variables CSS, sin volver a renderizar en cada cuadro.
  const girar = useCallback((yaw: number, pitch: number) => {
    raiz.current?.style.setProperty("--yaw", `${yaw}deg`);
    raiz.current?.style.setProperty("--pitch", `${pitch}deg`);
  }, []);

  return (
    <div ref={raiz} className="flex min-w-0 flex-col gap-4">
      <p className="flex items-start gap-2.5 rounded-xl bg-marron-bg px-4 py-3 text-sm leading-relaxed">
        <Info className="mt-0.5 size-4 shrink-0 text-marron" aria-hidden="true" />
        <span>
          <span className="font-medium">Todavía no hay recorridos de esta obra.</span> Así vas a poder ver tu
          departamento por dentro cuando se haga el primero.
        </span>
      </p>

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]">
        <Visor punto={punto} onGirar={girar} />

        <aside
          aria-label="Detalle del punto"
          className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <div className="flex items-center justify-between gap-2 px-5 py-4">
            <div>
              <p className="text-xs text-muted tabular-nums">
                Punto {indice + 1} de {PUNTOS.length}
              </p>
              <p className="text-lg font-medium tracking-tight" aria-live="polite">
                {punto.nombre}
              </p>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setIndice(indice - 1)}
                disabled={indice === 0}
                aria-label="Punto anterior"
                className={BOTON}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIndice(indice + 1)}
                disabled={indice === PUNTOS.length - 1}
                aria-label="Punto siguiente"
                className={BOTON}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <Bloque titulo="Qué se revisa acá">
            <ul className="flex flex-col gap-2">
              {punto.revisa.map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm leading-snug">
                  <Check className="mt-0.5 size-4 shrink-0 text-marron" aria-hidden="true" />
                  {r}
                </li>
              ))}
            </ul>
          </Bloque>

          <Bloque titulo="Etapas que confirma">
            <ul className="flex flex-wrap gap-1.5">
              {punto.confirma.map((c) => (
                <li key={c} className="rounded-full bg-subtle px-2.5 py-0.5 text-xs">
                  {c}
                </li>
              ))}
            </ul>
          </Bloque>

          <Bloque titulo="Quién lo hace">
            <p className="flex items-start gap-2 text-sm leading-relaxed text-muted">
              <UserCheck className="mt-0.5 size-4 shrink-0 text-marron" aria-hidden="true" />
              <span>
                Un veedor independiente, nunca la constructora. Si falta uno de los 5 puntos, la etapa no se confirma y
                el pago sigue en la bóveda.
              </span>
            </p>
          </Bloque>
        </aside>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5" aria-label="Planta">
            <div className="flex flex-col gap-0.5">
              <h3 className="text-sm font-medium">Los 5 puntos obligatorios</h3>
              <p className="text-xs text-muted">Tocá un número para ir a ese lugar.</p>
            </div>
            <Planta actual={indice} onElegir={setIndice} />
          </section>

          <section
            className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5"
            aria-label="Próximos recorridos"
          >
            <div className="flex flex-col gap-0.5">
              <h3 className="text-sm font-medium">Próximos recorridos</h3>
              <p className="text-xs text-muted">Siempre antes de que se tape lo que hay que ver.</p>
            </div>
            <ol className="flex flex-col gap-4">
              {PROXIMOS.map((r) => (
                <li key={r.id} className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marron-bg text-marron">
                    <CalendarClock className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-sm leading-snug">{r.nombre}</p>
                    <p className="text-xs text-muted tabular-nums">
                      {r.cuando} · {fechaLarga(r.fecha)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
