"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Abertura, Marca, Orientacion, Pared, Punto } from "@/lib/recorrido";

/** Ambiente en obra gris dibujado como un cubo CSS 3D visto desde adentro. */
const ANCHO = 1200;
const ALTO = 780;
/** Distancia focal: unos 100° de ancho, y algo menos en pantallas chicas para que se lean las etiquetas. */
const FOCO = "max(42cqw, 230px)";

const GIRO: Record<Orientacion, number> = { n: 0, e: -90, s: 180, o: 90 };

const VANO: Record<Abertura, { x: number; y: number; w: number; h: number }> = {
  puerta: { x: 465, y: 165, w: 270, h: 615 },
  paso: { x: 330, y: 120, w: 540, h: 660 },
  ventana: { x: 360, y: 165, w: 480, h: 345 },
  balcon: { x: 270, y: 150, w: 660, h: 630 },
  ventiluz: { x: 480, y: 135, w: 240, h: 150 },
};

/**
 * Pasa el SVG a un canvas. Como SVG directo, Chrome deja sin pintar partes de las caras grandes en 3D.
 */
function Textura({ ancho, alto, children }: { ancho: number; alto: number; children: ReactNode }) {
  const svg = useRef<SVGSVGElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!svg.current) return;
    let vigente = true;
    const imagen = new Image();
    imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg.current))}`;
    imagen
      .decode()
      .then(() => {
        if (vigente) lienzo.current?.getContext("2d")?.drawImage(imagen, 0, 0, ancho, alto);
      })
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [ancho, alto, children]);

  return (
    <>
      <svg ref={svg} viewBox={`0 0 ${ancho} ${alto}`} width={ancho} height={alto} className="hidden" aria-hidden="true">
        {children}
      </svg>
      <canvas ref={lienzo} width={ancho} height={alto} className="block max-w-none" aria-hidden="true" />
    </>
  );
}

function Vano({ tipo, id }: { tipo: Abertura; id: string }) {
  const v = VANO[tipo];
  const interior = tipo === "puerta" || tipo === "paso";
  return (
    <g>
      <rect x={v.x - 30} y={v.y - 34} width={v.w + 60} height={34} fill="#a39d97" />
      <rect x={v.x} y={v.y} width={v.w} height={v.h} fill={`url(#${id}-${interior ? "interior" : "cielo"})`} />
      {interior ? (
        <path
          d={`M${v.x} ${v.y + v.h} L${v.x + v.w * 0.2} ${v.y + v.h - 90} H${v.x + v.w * 0.8} L${v.x + v.w} ${v.y + v.h} Z`}
          fill="#8d8680"
        />
      ) : (
        <path
          d={`M${v.x} ${v.y + v.h} V${v.y + v.h * 0.72} h${v.w * 0.22} v${-v.h * 0.16} h${v.w * 0.2} v${v.h * 0.1} h${v.w * 0.24} v${-v.h * 0.06} h${v.w * 0.34} V${v.y + v.h} Z`}
          fill="#b7bcc1"
        />
      )}
      <rect x={v.x} y={v.y} width={v.w} height={v.h} fill="none" stroke="#6f6964" strokeWidth={8} />
    </g>
  );
}

const MARCO: Record<Marca["tipo"], { y: number; w: number; h: number }> = {
  agua: { y: 380, w: 190, h: 400 },
  desague: { y: 500, w: 150, h: 280 },
  electrica: { y: 590, w: 120, h: 110 },
  tablero: { y: 265, w: 240, h: 260 },
};

function Instalacion({ marca }: { marca: Marca }) {
  const x = marca.x * ANCHO;
  const marco = MARCO[marca.tipo];
  const anchoEtiqueta = marca.etiqueta.length * 17 + 40;

  return (
    <g>
      {marca.tipo === "agua" && (
        <g fill="none" strokeLinecap="round">
          <path d={`M${x - 45} 780 V430 M${x + 45} 780 V430`} stroke="#5f5852" strokeWidth={44} />
          <path d={`M${x - 45} 780 V430`} stroke="#4f86b5" strokeWidth={16} />
          <path d={`M${x + 45} 780 V430`} stroke="#b5574a" strokeWidth={16} />
          <circle cx={x - 45} cy={430} r={17} fill="#d9d4cf" stroke="#3f5f7c" strokeWidth={6} />
          <circle cx={x + 45} cy={430} r={17} fill="#d9d4cf" stroke="#7c3c33" strokeWidth={6} />
        </g>
      )}
      {marca.tipo === "desague" && (
        <g fill="none" strokeLinecap="round">
          <path d={`M${x} 780 V560`} stroke="#5f5852" strokeWidth={74} />
          <path d={`M${x} 780 V560`} stroke="#c9c3bb" strokeWidth={44} />
          <circle cx={x} cy={560} r={30} fill="#3a3633" stroke="#c9c3bb" strokeWidth={12} />
        </g>
      )}
      {marca.tipo === "electrica" && (
        <g fill="none">
          <path d={`M${x} 0 V620`} stroke="#5f5852" strokeWidth={30} />
          <path d={`M${x} 0 V620`} stroke="#c98a3c" strokeWidth={14} strokeDasharray="7 4" />
          <rect x={x - 36} y={615} width={72} height={56} rx={6} fill="#47423e" stroke="#c98a3c" strokeWidth={6} />
        </g>
      )}
      {marca.tipo === "tablero" && (
        <g fill="none">
          <path d={`M${x - 50} 0 V300 M${x} 0 V300 M${x + 50} 0 V300`} stroke="#5f5852" strokeWidth={26} />
          <path
            d={`M${x - 50} 0 V300 M${x} 0 V300 M${x + 50} 0 V300`}
            stroke="#c98a3c"
            strokeWidth={13}
            strokeDasharray="7 4"
          />
          <rect x={x - 95} y={290} width={190} height={210} rx={8} fill="#d8d4cf" stroke="#6f6964" strokeWidth={8} />
          <path d={`M${x - 70} 355 h140 M${x - 70} 425 h140`} stroke="#6f6964" strokeWidth={26} strokeDasharray="20 10" />
        </g>
      )}

      <rect
        x={x - marco.w / 2}
        y={marco.y}
        width={marco.w}
        height={marco.h - 8}
        rx={10}
        fill="none"
        stroke="#fff"
        strokeWidth={4}
        strokeDasharray="16 10"
      />
      <rect x={x - anchoEtiqueta / 2} y={marco.y - 66} width={anchoEtiqueta} height={54} rx={8} fill="#1a1a1acc" />
      <text x={x} y={marco.y - 27} textAnchor="middle" fontSize={34} fontWeight={600} fontFamily="Arial, Helvetica, sans-serif" fill="#fff">
        {marca.etiqueta}
      </text>
    </g>
  );
}

function Muro({ pared, id }: { pared: Pared; id: string }) {
  return (
    <Textura ancho={ANCHO} alto={ALTO}>
      <defs>
        <pattern id={`${id}-ladrillo`} width={100} height={108} patternUnits="userSpaceOnUse">
          <rect width={100} height={108} fill="#8c847d" />
          <rect x={2} y={2} width={96} height={50} fill="#b9aba0" />
          <rect x={-48} y={56} width={96} height={50} fill="#b1a398" />
          <rect x={52} y={56} width={96} height={50} fill="#b1a398" />
          <path d="M2 18 H98 M2 35 H98 M0 72 H48 M52 72 H100 M0 89 H48 M52 89 H100" stroke="#a09287" strokeWidth={2} />
        </pattern>
        <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfe7ee" />
          <stop offset="1" stopColor="#f8f7f3" />
        </linearGradient>
        <linearGradient id={`${id}-interior`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d5752" />
          <stop offset="1" stopColor="#a59d96" />
        </linearGradient>
        <linearGradient id={`${id}-sombra`}>
          <stop offset="0" stopColor="#000" stopOpacity={0.42} />
          <stop offset="0.16" stopColor="#000" stopOpacity={0.06} />
          <stop offset="0.84" stopColor="#000" stopOpacity={0.06} />
          <stop offset="1" stopColor="#000" stopOpacity={0.42} />
        </linearGradient>
      </defs>
      <rect width={ANCHO} height={ALTO} fill={`url(#${id}-ladrillo)`} />
      <rect width={ANCHO} height={56} fill="#9c958f" />
      <rect width={ANCHO} height={ALTO} fill={`url(#${id}-sombra)`} />
      {pared.abertura && <Vano tipo={pared.abertura} id={id} />}
      {pared.marcas?.map((m) => (
        <Instalacion key={`${m.tipo}-${m.x}`} marca={m} />
      ))}
    </Textura>
  );
}

function Losa({ techo, id }: { techo: boolean; id: string }) {
  return (
    <Textura ancho={ANCHO} alto={ANCHO}>
      <defs>
        <pattern id={`${id}-tabla`} width={120} height={ANCHO} patternUnits="userSpaceOnUse">
          <rect width={120} height={ANCHO} fill="#b5b0aa" />
          <path d={`M0 0 V${ANCHO}`} stroke="#948e88" strokeWidth={5} />
        </pattern>
        <radialGradient id={`${id}-luz`}>
          <stop offset="0.35" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </radialGradient>
      </defs>
      <rect width={ANCHO} height={ANCHO} fill={techo ? `url(#${id}-tabla)` : "#a29a92"} />
      {techo && (
        <g>
          <path d="M600 600 H1200" stroke="#c98a3c" strokeWidth={14} strokeDasharray="7 4" />
          <circle cx={600} cy={600} r={44} fill="#47423e" stroke="#c98a3c" strokeWidth={9} />
        </g>
      )}
      <rect width={ANCHO} height={ANCHO} fill={`url(#${id}-luz)`} />
    </Textura>
  );
}

function Cara({
  giro,
  ancho,
  alto,
  fondo,
  children,
}: {
  giro: string;
  ancho: number;
  alto: number;
  fondo: number;
  children: ReactNode;
}) {
  return (
    <div
      className="absolute"
      style={{
        width: ancho,
        height: alto,
        left: -ancho / 2,
        top: -alto / 2,
        transform: `${giro} translateZ(${-fondo}px)`,
      }}
    >
      {children}
    </div>
  );
}

/** Gira con las variables CSS --yaw y --pitch, que escribe el visor. */
export function Ambiente({ punto }: { punto: Punto }) {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ perspective: FOCO }}>
      <div
        className="absolute left-1/2 top-1/2 size-0"
        style={{
          transformStyle: "preserve-3d",
          transform: `translateZ(${FOCO}) rotateX(var(--pitch, 0deg)) rotateY(var(--yaw, 0deg))`,
        }}
      >
        {(Object.keys(GIRO) as Orientacion[]).map((o) => (
          <Cara key={o} giro={`rotateY(${GIRO[o]}deg)`} ancho={ANCHO} alto={ALTO} fondo={ANCHO / 2 - 1}>
            <Muro pared={punto.paredes[o]} id={`${punto.id}-${o}`} />
          </Cara>
        ))}
        <Cara giro="rotateX(-90deg)" ancho={ANCHO} alto={ANCHO} fondo={ALTO / 2 - 1}>
          <Losa techo id={`${punto.id}-techo`} />
        </Cara>
        <Cara giro="rotateX(90deg)" ancho={ANCHO} alto={ANCHO} fondo={ALTO / 2 - 1}>
          <Losa techo={false} id={`${punto.id}-piso`} />
        </Cara>
      </div>
    </div>
  );
}
