import { Account, BASE_FEE, Contract, Networks, TransactionBuilder, rpc, scValToNative } from "@stellar/stellar-sdk";
import datos from "@/data/boveda.json";

/** Bóveda de pagos por etapa desplegada en Stellar testnet (ver soroban/TESTNET.md). */
export const CONTRATO = datos.contrato;
const RPC_TESTNET = "https://soroban-testnet.stellar.org";
/** Cuenta pública del comprador de prueba. Solo se usa para simular la lectura: no firma nada. */
const LECTOR = "GBX6A277JEJHHVQC5KTWU6LHJ4I36H4TEDD5NW6SJ4C45RDYLVHCJJQG";
const STROOPS_POR_XLM = 10_000_000;

export type EstadoPago = "Pendiente" | "Fondeado" | "Liberado" | "Devuelto";

export type Movimiento = { texto: string; tx: string };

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
  /** Hash SHA-256 de la foto de la cámara que liberó plata, en hex. */
  evidencia: string | null;
  /** Fecha de esa foto, si es una de las fotos de la obra. */
  fotoEvidencia: string | null;
  movimientos: Movimiento[];
};

/** Lo que devuelve `hitos()` del contrato después de `scValToNative`. */
type HitoCrudo = {
  nombre: string;
  monto: bigint;
  depositado: bigint;
  liberado: bigint;
  vence: bigint;
  estado: [EstadoPago] | EstadoPago;
  evidencia?: Uint8Array | null;
};

const aXlm = (stroops: bigint) => Number(stroops) / STROOPS_POR_XLM;
const aHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export function normalizar(crudos: HitoCrudo[]): EtapaBoveda[] {
  const fotos: Record<string, string> = datos.fotos;
  const movimientos: Record<string, Movimiento[]> = datos.movimientos;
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
      fotoEvidencia: evidencia ? (fotos[evidencia] ?? null) : null,
      movimientos: movimientos[String(id)] ?? [],
    };
  });
}

/** Lee todas las etapas del contrato simulando `hitos()` contra el RPC de testnet. */
export async function leerBoveda(): Promise<EtapaBoveda[]> {
  const servidor = new rpc.Server(RPC_TESTNET);
  const consulta = new TransactionBuilder(new Account(LECTOR, "0"), {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(new Contract(CONTRATO).call("hitos"))
    .setTimeout(30)
    .build();
  const simulacion = await servidor.simulateTransaction(consulta);
  if (!rpc.Api.isSimulationSuccess(simulacion) || !simulacion.result) {
    throw new Error("No se pudo leer la bóveda en Stellar testnet.");
  }
  return normalizar(scValToNative(simulacion.result.retval) as HitoCrudo[]);
}
