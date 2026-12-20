import type Anthropic from "@anthropic-ai/sdk";
import { resumen, type EtapaBoveda } from "./boveda";
import { constructora, proyecto } from "./datos";
import { ETIQUETA_PRUEBA, pruebaDeEtapa } from "./pruebas";
import { PROXIMOS, PUNTOS } from "./recorrido";
import { cronograma } from "./reglas";
import { listarObservaciones } from "./store";
import type { ObservacionConFoto } from "./tipos";

const HOY = proyecto.fecha_demo;

export const tools: Anthropic.Tool[] = [
  {
    name: "ver_cronograma",
    description:
      "Etapas de obra prometidas en el boleto con su fecha y el estado calculado contra la evidencia: cumplido, cumplido_con_atraso, pendiente o vencido_sin_evidencia.",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "ver_observaciones",
    description:
      "Lo que el agente de visión registró en cada foto de la cámara de obra, ordenado por fecha. Filtrá con desde/hasta (AAAA-MM-DD) si hace falta.",
    input_schema: {
      type: "object",
      properties: { desde: { type: "string" }, hasta: { type: "string" } },
      required: [],
    },
  },
  {
    name: "ver_constructora",
    description: "Ficha de la constructora: indicadores con su origen (verificado, declarado o reportado).",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "ver_boveda",
    description:
      "Bóveda de pagos por etapa, leída en vivo del contrato en Stellar testnet. Montos en XLM de prueba: cuánto se pagó a la constructora, cuánto sigue retenido, cuánto falta y cuánto volvió al comprador, con qué se confirma cada etapa.",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "ver_recorrido",
    description:
      "Recorrido 360 por el interior, lo que la cámara fija no puede ver: puntos obligatorios, qué se revisa en cada uno y cuándo va cada recorrido. Todavía no se hizo ninguno.",
    input_schema: { type: "object", properties: {}, required: [] },
  },
];

/** Las etapas de la bóveda como las necesita el chat: sin hashes ni transacciones. */
export function bovedaParaChat(etapas: EtapaBoveda[]) {
  return {
    moneda: "XLM de prueba (testnet)",
    resumen: resumen(etapas),
    etapas: etapas.map((e) => ({
      nombre: e.nombre,
      monto: e.monto,
      depositado: e.depositado,
      liberado: e.liberado,
      estado: e.estado,
      vence: e.vence,
      se_confirma_con: ETIQUETA_PRUEBA[pruebaDeEtapa(e.id)],
    })),
  };
}

/** El SDK de Stellar se carga recién cuando alguien pregunta por la plata. */
export async function leerBovedaEnVivo(): Promise<EtapaBoveda[] | null> {
  try {
    const { leerBoveda } = await import("./boveda-rpc");
    return await leerBoveda();
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function ejecutarHerramienta(
  nombre: string,
  input: unknown,
  lista?: ObservacionConFoto[],
) {
  const obs = lista ?? (await listarObservaciones());
  switch (nombre) {
    case "ver_cronograma":
      return {
        hoy: HOY,
        entrega_prometida: proyecto.entrega_prometida,
        hitos: cronograma(obs),
      };
    case "ver_observaciones": {
      const { desde, hasta } = (input ?? {}) as { desde?: string; hasta?: string };
      return obs.filter((item) => (!desde || item.fecha >= desde) && (!hasta || item.fecha <= hasta));
    }
    case "ver_constructora":
      return constructora;
    case "ver_boveda": {
      const etapas = await leerBovedaEnVivo();
      return etapas ? bovedaParaChat(etapas) : { error: "No se pudo leer el contrato en Stellar testnet." };
    }
    case "ver_recorrido":
      return {
        recorridos_hechos: 0,
        quien_lo_hace: "Un veedor independiente, nunca la constructora",
        puntos: PUNTOS.map(({ nombre, revisa, confirma }) => ({ nombre, revisa, confirma })),
        proximos: PROXIMOS,
      };
    default:
      return { error: `herramienta desconocida: ${nombre}` };
  }
}
