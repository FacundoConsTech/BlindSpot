import { Account, BASE_FEE, Contract, Networks, TransactionBuilder, rpc, scValToNative } from "@stellar/stellar-sdk";
import { CONTRATO, normalizar, type EtapaBoveda, type HitoCrudo } from "./boveda";

const RPC_TESTNET = "https://soroban-testnet.stellar.org";
/** Cuenta pública del comprador de prueba. Solo se usa para simular la lectura: no firma nada. */
const LECTOR = "GBX6A277JEJHHVQC5KTWU6LHJ4I36H4TEDD5NW6SJ4C45RDYLVHCJJQG";

/** Lee todas las etapas del contrato simulando `hitos()` contra el RPC de testnet. Solo en el servidor. */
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
