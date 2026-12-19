import { cronograma } from "./datos";

export type Orientacion = "n" | "e" | "s" | "o";

export type Abertura = "puerta" | "paso" | "ventana" | "balcon" | "ventiluz";

export type Marca = {
  tipo: "agua" | "desague" | "electrica" | "tablero";
  /** Posición horizontal en la pared, de 0 a 1. */
  x: number;
  etiqueta: string;
};

export type Pared = { abertura?: Abertura; marcas?: Marca[] };

export type Punto = {
  id: string;
  nombre: string;
  /** Posición en la planta de 300 × 200. */
  x: number;
  y: number;
  /** Hacia dónde mira al entrar, en grados desde el norte de la planta. */
  inicio: number;
  revisa: string[];
  confirma: string[];
  paredes: Record<Orientacion, Pared>;
};

/** Recorrido de ejemplo: todavía no hay imágenes 360 de la obra. */
export const PUNTOS: Punto[] = [
  {
    id: "ingreso",
    nombre: "Ingreso",
    x: 112,
    y: 160,
    inicio: 250,
    revisa: ["Tablero eléctrico colocado", "Cañerías que salen del tablero", "Paredes levantadas hasta el techo"],
    confirma: ["Mampostería", "Instalación eléctrica"],
    paredes: {
      n: { abertura: "puerta" },
      e: { abertura: "paso" },
      s: { abertura: "puerta" },
      o: { marcas: [{ tipo: "tablero", x: 0.5, etiqueta: "Tablero eléctrico" }] },
    },
  },
  {
    id: "cocina",
    nombre: "Cocina",
    x: 225,
    y: 160,
    inicio: 165,
    revisa: ["Agua fría y caliente de la mesada", "Desagüe de la pileta", "Tomas sobre la mesada"],
    confirma: ["Instalaciones sanitarias", "Instalación eléctrica"],
    paredes: {
      n: { abertura: "paso" },
      e: { abertura: "ventana" },
      s: {
        marcas: [
          { tipo: "electrica", x: 0.2, etiqueta: "Toma" },
          { tipo: "agua", x: 0.5, etiqueta: "Agua fría y caliente" },
          { tipo: "desague", x: 0.78, etiqueta: "Desagüe" },
        ],
      },
      o: { abertura: "paso" },
    },
  },
  {
    id: "estar",
    nombre: "Estar comedor",
    x: 225,
    y: 55,
    inicio: 50,
    revisa: ["Salida al balcón", "Boca de luz en el techo", "Tomas en las paredes"],
    confirma: ["Mampostería", "Instalación eléctrica"],
    paredes: {
      n: { abertura: "balcon" },
      e: {
        marcas: [
          { tipo: "electrica", x: 0.28, etiqueta: "Toma" },
          { tipo: "electrica", x: 0.72, etiqueta: "Toma y TV" },
        ],
      },
      s: { abertura: "paso" },
      o: { abertura: "puerta" },
    },
  },
  {
    id: "dormitorio",
    nombre: "Dormitorio",
    x: 60,
    y: 55,
    inicio: 300,
    revisa: ["Vano de la ventana", "Tomas a los costados de la cama", "Boca de luz en el techo"],
    confirma: ["Mampostería", "Instalación eléctrica"],
    paredes: {
      n: { abertura: "ventana" },
      e: { abertura: "puerta" },
      s: { abertura: "puerta" },
      o: {
        marcas: [
          { tipo: "electrica", x: 0.25, etiqueta: "Toma" },
          { tipo: "electrica", x: 0.75, etiqueta: "Toma" },
        ],
      },
    },
  },
  {
    id: "bano",
    nombre: "Baño",
    x: 37,
    y: 155,
    inicio: 265,
    revisa: ["Agua de la ducha y el lavatorio", "Desagüe del inodoro", "Cañerías a la vista, sin tapar"],
    confirma: ["Instalaciones sanitarias"],
    paredes: {
      n: { abertura: "puerta" },
      e: { marcas: [{ tipo: "agua", x: 0.5, etiqueta: "Agua de la ducha" }] },
      s: { abertura: "ventiluz" },
      o: {
        marcas: [
          { tipo: "agua", x: 0.3, etiqueta: "Agua del lavatorio" },
          { tipo: "desague", x: 0.68, etiqueta: "Desagüe cloacal" },
        ],
      },
    },
  },
];

const tarea = (id: string) => cronograma.find((t) => t.id === id);

/** Cada recorrido se hace antes de que la tarea siguiente tape lo que hay que ver. */
export const PROXIMOS = [
  { id: "mamposteria", cuando: "Al terminar", fecha: tarea("mamposteria")?.fin },
  { id: "sanitarias", cuando: "Antes de los contrapisos", fecha: tarea("contrapisos")?.inicio },
  { id: "electrica", cuando: "Antes de los revoques", fecha: tarea("revoques")?.inicio },
].flatMap((r) => {
  const nombre = tarea(r.id)?.nombre;
  return nombre && r.fecha ? [{ ...r, nombre, fecha: r.fecha }] : [];
});
