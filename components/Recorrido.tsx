"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, Building2, Camera, Lock, Rotate3d, Sparkles, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Logotipo } from "./Logo";

// Nodos del diagrama (centro de cada caja, en el viewBox de 440 × 300).
const NODOS = {
  vos: { x: 70, y: 150, nombre: "Vos", Icono: User },
  agente: { x: 220, y: 56, nombre: "Blind Spot", Icono: Sparkles },
  camara: { x: 370, y: 56, nombre: "Cámara fija", Icono: Camera },
  visita: { x: 370, y: 150, nombre: "Recorrido 360", Icono: Rotate3d },
  boveda: { x: 220, y: 244, nombre: "Bóveda", Icono: Lock },
  constructora: { x: 370, y: 244, nombre: "Constructora", Icono: Building2 },
} satisfies Record<string, { x: number; y: number; nombre: string; Icono: LucideIcon }>;

type Nodo = keyof typeof NODOS;

const ARISTAS: [Nodo, Nodo][] = [
  ["vos", "agente"],
  ["vos", "boveda"],
  ["camara", "agente"],
  ["visita", "agente"],
  ["agente", "boveda"],
  ["boveda", "constructora"],
];

type Paso = {
  titulo: string;
  texto: string;
  // Recorrido del puntito, de nodo en nodo, y lo que lleva.
  ruta: Nodo[];
  lleva?: string;
  nota?: string;
};

const PASOS: Paso[] = [
  {
    titulo: "Cargás tu boleto",
    texto: "Le contás a Blind Spot qué compraste: las etapas de la obra, cuánto pagás en cada una y para cuándo están prometidos.",
    ruta: ["vos", "agente"],
    lleva: "boleto",
  },
  {
    titulo: "Depositás el pago de la etapa",
    texto: "La plata sale de tu billetera y queda retenida en un contrato en Stellar. No la toca nadie: ni vos, ni la constructora, ni Blind Spot.",
    ruta: ["vos", "boveda"],
    lleva: "XLM",
  },
  {
    titulo: "La cámara fija mira la obra por fuera",
    texto: "Puesta en altura, saca una foto por día de lo que se ve desde afuera: excavación, estructura y fachada. Nadie la carga a mano, así que la constructora no elige qué mostrar.",
    ruta: ["camara", "agente"],
    lleva: "foto",
  },
  {
    titulo: "El recorrido 360 la muestra por dentro",
    texto: "Lo que la cámara fija no ve, como las instalaciones, lo registra un veedor independiente ambiente por ambiente, antes de que se tape. Si falta uno, la etapa no se confirma.",
    ruta: ["visita", "agente"],
    lleva: "360",
    nota: "En desarrollo: por ahora la app muestra un ejemplo dibujado.",
  },
  {
    titulo: "El agente compara",
    texto: "La IA compara esas imágenes con el cronograma del boleto y marca qué avanzó. Si una etapa se atrasa, te avisa.",
    ruta: ["agente"],
  },
  {
    titulo: "Se libera el pago",
    texto: "Si las imágenes prueban que la etapa se terminó, el agente firma y la bóveda le paga a la constructora. En la red queda la huella de la imagen que lo justificó.",
    ruta: ["agente", "boveda", "constructora"],
    lleva: "pago",
  },
  {
    titulo: "Si no avanza, la plata vuelve",
    texto: "Si la etapa vence y ni la cámara ni el recorrido la muestran terminada, reclamás y la bóveda te devuelve lo que depositaste.",
    ruta: ["boveda", "vos"],
    lleva: "XLM",
  },
  {
    titulo: "Preguntale cuando quieras",
    texto: "¿Cómo viene? ¿Estamos atrasados? Te responde citando la foto que lo prueba.",
    ruta: ["agente", "vos"],
    lleva: "respuesta",
  },
];

const ANCHO = 136;
const ALTO = 44;

function trazo(ruta: Nodo[]) {
  return ruta.map((n, i) => `${i === 0 ? "M" : "L"}${NODOS[n].x},${NODOS[n].y}`).join(" ");
}

function activa([a, b]: [Nodo, Nodo], ruta: Nodo[]) {
  return ruta.some((n, i) => i > 0 && ((ruta[i - 1] === a && n === b) || (ruta[i - 1] === b && n === a)));
}

const MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";
function suscribirMovimiento(aviso: () => void) {
  const consulta = window.matchMedia(MOVIMIENTO_REDUCIDO);
  consulta.addEventListener("change", aviso);
  return () => consulta.removeEventListener("change", aviso);
}

function Diagrama({ paso }: { paso: Paso }) {
  const quieto = useSyncExternalStore(suscribirMovimiento, () => window.matchMedia(MOVIMIENTO_REDUCIDO).matches, () => true);
  const enUso = new Set(paso.ruta);

  return (
    <svg viewBox="0 0 440 300" className="h-auto w-full" role="img" aria-label={`Diagrama: ${paso.titulo}`}>
      {ARISTAS.map((arista) => {
        const [a, b] = arista;
        const on = activa(arista, paso.ruta);
        return (
          <line
            key={`${a}-${b}`}
            x1={NODOS[a].x}
            y1={NODOS[a].y}
            x2={NODOS[b].x}
            y2={NODOS[b].y}
            stroke={on ? "var(--marron)" : "var(--line)"}
            strokeWidth={on ? 2 : 1.5}
            strokeDasharray={on ? "0" : "4 5"}
            className="transition-[stroke] duration-500"
          />
        );
      })}

      {(Object.keys(NODOS) as Nodo[]).map((clave) => {
        const { x, y, nombre, Icono } = NODOS[clave];
        const on = enUso.has(clave);
        return (
          <g key={clave} className="transition-opacity duration-500" opacity={on ? 1 : 0.45}>
            {on && paso.ruta.length === 1 &&
              // Ondas de "sensor": anillos que salen de la caja, crecen y se desvanecen en cadena.
              (quieto ? (
                <rect x={x - ANCHO / 2 - 8} y={y - ALTO / 2 - 8} width={ANCHO + 16} height={ALTO + 16} rx={18} fill="none" stroke="var(--marron)" strokeOpacity={0.4} />
              ) : (
                [0, 0.6, 1.2].map((demora) => (
                  <rect key={demora} x={x - ANCHO / 2} y={y - ALTO / 2} width={ANCHO} height={ALTO} rx={12} fill="none" stroke="var(--marron)" strokeWidth={1.5} opacity={0}>
                    <animate attributeName="x" values={`${x - ANCHO / 2};${x - ANCHO / 2 - 34}`} dur="1.8s" begin={`${demora}s`} repeatCount="indefinite" />
                    <animate attributeName="y" values={`${y - ALTO / 2};${y - ALTO / 2 - 34}`} dur="1.8s" begin={`${demora}s`} repeatCount="indefinite" />
                    <animate attributeName="width" values={`${ANCHO};${ANCHO + 68}`} dur="1.8s" begin={`${demora}s`} repeatCount="indefinite" />
                    <animate attributeName="height" values={`${ALTO};${ALTO + 68}`} dur="1.8s" begin={`${demora}s`} repeatCount="indefinite" />
                    <animate attributeName="rx" values="12;34" dur="1.8s" begin={`${demora}s`} repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.7;0" dur="1.8s" begin={`${demora}s`} repeatCount="indefinite" />
                  </rect>
                ))
              ))}
            <rect
              x={x - ANCHO / 2}
              y={y - ALTO / 2}
              width={ANCHO}
              height={ALTO}
              rx={12}
              fill={on && paso.ruta.length === 1 ? "var(--marron-bg)" : "var(--surface)"}
              stroke={on ? "var(--marron)" : "var(--line)"}
              strokeWidth={on ? 1.5 : 1}
            />
            <Icono x={x - ANCHO / 2 + 11} y={y - 9} width={18} height={18} color={on ? "var(--marron)" : "var(--muted)"} strokeWidth={1.75} />
            <text x={x - ANCHO / 2 + 36} y={y + 5} fontSize={13} fontWeight={500} fill="var(--fg)">
              {nombre}
            </text>
          </g>
        );
      })}

      {paso.ruta.length > 1 && (
        <g key={paso.titulo}>
          <circle r={6} fill="var(--marron)" />
          {paso.lleva && (
            <text y={-12} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--marron)">
              {paso.lleva}
            </text>
          )}
          {quieto ? null : <animateMotion dur={`${paso.ruta.length * 0.9}s`} repeatCount="indefinite" path={trazo(paso.ruta)} />}
          {quieto && <animateMotion dur="0.01s" fill="freeze" keyPoints="0.5;0.5" keyTimes="0;1" path={trazo(paso.ruta)} />}
        </g>
      )}
    </svg>
  );
}

function irA(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Portada y recorrido guiado: al bajar, cada paso se enciende en el diagrama.
export function Recorrido() {
  const [actual, setActual] = useState(0);
  const pasos = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) setActual(Number((entrada.target as HTMLElement).dataset.paso));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    pasos.current.forEach((paso) => paso && observador.observe(paso));
    return () => observador.disconnect();
  }, []);

  return (
    <>
      <section className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-3xl flex-col items-center justify-center gap-6 px-4 py-16 text-center">
        <Logotipo className="animar-entrada text-[22px]" />
        <h1 className="animar-entrada text-balance text-[2.2rem] font-normal leading-tight tracking-tight sm:text-[3.2rem]">
          Tu depto en pozo, visto por una cámara.
        </h1>
        <p className="animar-entrada max-w-xl text-pretty text-[16px] leading-relaxed text-fg/75" style={{ animationDelay: "80ms" }}>
          Blind Spot sigue la obra por fuera con una cámara fija y por dentro con un recorrido 360, la compara con lo que prometió el boleto y solo libera tu pago cuando las imágenes prueban el avance.
        </p>
        <div className="animar-entrada flex flex-wrap justify-center gap-3" style={{ animationDelay: "160ms" }}>
          <button
            type="button"
            onClick={() => irA("recorrido")}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-marron px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Cómo funciona
            <ArrowDown className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => irA("preguntar")}
            className="inline-flex h-10 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium transition-colors hover:bg-subtle"
          >
            Preguntale a la obra de ejemplo
          </button>
        </div>
      </section>

      <section id="recorrido" className="mx-auto grid w-full max-w-5xl scroll-mt-14 gap-6 px-4 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
        <div className="sticky top-14 z-10 order-first self-start border-b border-line bg-bg/95 py-3 backdrop-blur lg:top-24 lg:order-last lg:border-0 lg:bg-transparent lg:py-0">
          <div className="mx-auto max-w-md lg:max-w-none">
            <Diagrama paso={PASOS[actual]} />
          </div>
        </div>

        <ol className="flex flex-col">
          {PASOS.map((paso, indice) => (
            <li
              key={paso.titulo}
              ref={(el) => {
                pasos.current[indice] = el;
              }}
              data-paso={indice}
              className={`flex min-h-[55vh] flex-col justify-center gap-2 transition-all duration-500 lg:min-h-[70vh] ${
                indice === actual ? "translate-y-0 opacity-100" : "translate-y-2 opacity-30"
              }`}
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-marron tabular-nums">
                Paso {indice + 1} de {PASOS.length}
              </span>
              <h2 className="text-balance text-2xl font-medium tracking-tight sm:text-3xl">{paso.titulo}</h2>
              <p className="max-w-md text-pretty leading-relaxed text-muted">{paso.texto}</p>
              {paso.nota && (
                <p className="mt-1 max-w-md self-start rounded-md bg-marron-bg px-3 py-1.5 text-sm text-marron">{paso.nota}</p>
              )}
              {indice === PASOS.length - 1 && (
                <button
                  type="button"
                  onClick={() => irA("preguntar")}
                  className="mt-2 inline-flex h-10 items-center gap-2 self-start rounded-md bg-marron px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Probalo con la obra de ejemplo
                  <ArrowDown className="size-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
