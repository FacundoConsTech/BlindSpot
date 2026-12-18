import datos from "@/data/boveda.json";

/** Bóveda de pagos por etapa desplegada en Stellar testnet (ver soroban/TESTNET.md). */
export const CONTRATO = datos.contrato;
export const EXPLORADOR = "https://stellar.expert/explorer/testnet";
const STROOPS_POR_XLM = 10_000_000;

export type EstadoPago = "Pendiente" | "Fondeado" | "Liberado" | "Devuelto";

export type TipoMovimiento = "deposito" | "cuota" | "parcial" | "liberacion" | "devolucion";

export type Movimiento = {
  tipo: TipoMovimiento;
  /** En XLM. */
  monto: number;
  texto: string;
  tx: string;
  /** Fecha de la foto de la cámara que justificó el movimiento, si la hubo. */
  foto?: string;
};

export type EtapaBoveda = {
  id: number;
  nombre: string;
  /** Montos en XLM. */
  monto: number;
  depositado: number;
  liberado: number;
  /** Fecha límite, ISO. */
  vence: string;
  estado: EstadoPago;
  /** Hash SHA-256 de la última foto de la cámara que liberó plata, en hex. */
  evidencia: string | null;
  /** Fecha de esa foto, si es una de las fotos de la obra. */
  fotoEvidencia: string | null;
  movimientos: Movimiento[];
};

export type Resumen = {
  /** Lo que ya pasó a la constructora. */
  pagado: number;
  /** Lo que el contrato tiene guardado ahora. */
  retenido: number;
  /** Lo que falta depositar de las etapas vigentes. */
  faltaPagar: number;
  /** Lo que volvió al comprador por etapas vencidas sin avance. */
  devuelto: number;
};

/** Lo que devuelve `hitos()` del contrato después de `scValToNative`. */
export type HitoCrudo = {
  nombre: string;
  monto: bigint;
  depositado: bigint;
  liberado: bigint;
  vence: bigint;
  estado: [EstadoPago] | EstadoPago;
  evidencia?: Uint8Array | null;
};

const FOTOS: Record<string, string> = datos.fotos;
const MOVIMIENTOS = datos.movimientos as Record<string, Movimiento[]>;

const aXlm = (stroops: bigint) => Number(stroops) / STROOPS_POR_XLM;
const aHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/** Hash SHA-256 registrado para la foto de esa fecha. */
export function hashDeFoto(fecha: string): string | null {
  return Object.entries(FOTOS).find(([, f]) => f === fecha)?.[0] ?? null;
}

export function normalizar(crudos: HitoCrudo[]): EtapaBoveda[] {
  return crudos.map((h, id) => {
    const evidencia = h.evidencia ? aHex(h.evidencia) : null;
    return {
      id,
      nombre: h.nombre,
      monto: aXlm(h.monto),
      depositado: aXlm(h.depositado),
      liberado: aXlm(h.liberado),
      vence: new Date(Number(h.vence) * 1000).toISOString(),
      estado: Array.isArray(h.estado) ? h.estado[0] : h.estado,
      evidencia,
      fotoEvidencia: evidencia ? (FOTOS[evidencia] ?? null) : null,
      movimientos: MOVIMIENTOS[String(id)] ?? [],
    };
  });
}

export function resumen(etapas: EtapaBoveda[]): Resumen {
  let pagado = 0;
  let retenido = 0;
  let faltaPagar = 0;
  let devuelto = 0;
  for (const e of etapas) {
    pagado += e.liberado;
    if (e.estado === "Devuelto") {
      devuelto += e.movimientos.filter((m) => m.tipo === "devolucion").reduce((total, m) => total + m.monto, 0);
      continue;
    }
    retenido += e.depositado - e.liberado;
    faltaPagar += e.monto - e.depositado;
  }
  return { pagado, retenido, faltaPagar, devuelto };
}
