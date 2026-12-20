import { resumen, type EtapaBoveda } from "./boveda";
import { constructora, proyecto } from "./datos";
import { ETIQUETA_ETAPA, ETIQUETA_HITO } from "./estados";
import { fechaLarga } from "./fechas";
import { leerBovedaEnVivo } from "./herramientas";
import { PROXIMOS, PUNTOS } from "./recorrido";
import { cronograma, fotosOrdenadas } from "./reglas";
import { listarObservaciones } from "./store";
import type { ObservacionConFoto } from "./tipos";

// Modo demo: respuestas armadas con los datos reales del proyecto, sin llamar al modelo.
// Se usa cuando no hay ANTHROPIC_API_KEY o cuando MOCK_AI=1.

export type HerramientaDemo =
  | "ver_cronograma"
  | "ver_observaciones"
  | "ver_constructora"
  | "ver_boveda"
  | "ver_recorrido";

export type Tema = "recorrido" | "boveda" | "constructora" | "cronograma" | "cambios" | "general";

export function usarDemo() {
  return !process.env.ANTHROPIC_API_KEY || process.env.MOCK_AI === "1";
}

function normalizar(texto: string) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function etapa(obs: ObservacionConFoto) {
  return obs.etapa === "no_determinable" ? "etapa no determinable" : ETIQUETA_ETAPA[obs.etapa].toLowerCase();
}

/** De qué habla la pregunta. El orden importa: "¿quién hace el recorrido?" no es sobre la constructora. */
export function temaDe(pregunta: string): Tema {
  const q = normalizar(pregunta);
  const preguntaPorUnaEtapa = q.includes("pasa con");
  if (!preguntaPorUnaEtapa && /\b(360|recorridos?|veedor|interior|por dentro|adentro|instalacion(es)?|canerias?)\b/.test(q)) {
    return "recorrido";
  }
  if (
    !preguntaPorUnaEtapa &&
    /\b(boveda|stellar|contrato|plata|dinero|cuotas?|pag(o|os|ar|ue|as|amos|ado)|retenid[oa]s?|reten(er|ida)|deposit\w*|devuel\w*|devol\w*|vence|vencen)\b/.test(q)
  ) {
    return "boveda";
  }
  if (q.includes("constructora") || q.includes("quien")) return "constructora";
  if (/atras|boleto|cronograma|hito|etapa|pasa con/.test(q)) return "cronograma";
  if (/cambi|desde|avanz/.test(q)) return "cambios";
  return "general";
}

export function textoBoveda(etapas: EtapaBoveda[]) {
  const { pagado, retenido, faltaPagar, devuelto } = resumen(etapas);
  const detalle: Record<EtapaBoveda["estado"], (e: EtapaBoveda) => string> = {
    Liberado: (e) => `confirmada, se liberaron ${e.liberado} XLM a la constructora`,
    Fondeado: (e) => `${e.depositado - e.liberado} XLM retenidos hasta que se confirme`,
    Pendiente: (e) => `pagaste ${e.depositado} de ${e.monto} XLM en cuotas y siguen retenidos`,
    Devuelto: () => "venció sin prueba y lo que habías pagado volvió a vos",
  };
  return [
    `La constructora cobró **${pagado} XLM** y hay **${retenido} XLM retenidos** en el contrato. Te falta pagar ${faltaPagar} XLM y te volvieron ${devuelto} XLM.`,
    ...etapas.map((e) => `- **${e.nombre}**: ${detalle[e.estado](e)}.`),
    "",
    "Si una etapa vence sin prueba de avance, recuperás lo que seguía retenido. Es plata de prueba en Stellar testnet; el detalle está en la sección Bóveda.",
  ].join("\n");
}

function textoRecorrido() {
  return [
    "La cámara fija ve la obra por fuera. Lo de adentro, como las instalaciones, se confirma con un **recorrido 360** que hace un veedor independiente, nunca la constructora.",
    `Son ${PUNTOS.length} puntos obligatorios: ${PUNTOS.map((p) => p.nombre.toLowerCase()).join(", ")}. Cada recorrido va antes de que se tape lo que hay que ver:`,
    ...PROXIMOS.map((r) => `- **${r.nombre}**: ${fechaLarga(r.fecha)}.`),
    "",
    "Todavía no se hizo ninguno en esta obra: lo que ves en la sección Obra es un dibujo de ejemplo.",
  ].join("\n");
}

export async function respuestaDemo(
  pregunta: string,
): Promise<{ herramientas: HerramientaDemo[]; texto: string }> {
  const fotos = fotosOrdenadas(await listarObservaciones());
  const hitos = cronograma(fotos);
  const ultima = fotos.at(-1);
  const primera = fotos[0];
  const vencidos = hitos.filter((h) => h.estado === "vencido_sin_evidencia");
  const cumplidos = hitos.filter((h) => h.estado === "cumplido" || h.estado === "cumplido_con_atraso");
  const tema = temaDe(pregunta);

  if (tema === "recorrido") {
    return { herramientas: ["ver_recorrido"], texto: textoRecorrido() };
  }

  if (tema === "boveda") {
    const etapas = await leerBovedaEnVivo();
    return {
      herramientas: ["ver_boveda"],
      texto: etapas
        ? textoBoveda(etapas)
        : "Ahora no pude leer el contrato en Stellar testnet. Probá de nuevo en un rato o mirá la sección Bóveda.",
    };
  }

  if (tema === "constructora") {
    const lineas = constructora.indicadores
      .slice(0, 4)
      .map((i) => `- **${i.agente}**: ${i.dato} (${i.origen}).`);
    return {
      herramientas: ["ver_constructora"],
      texto: [`**${constructora.nombre}**. Esto es lo que se pudo verificar:`, ...lineas].join("\n"),
    };
  }

  if (tema === "cronograma") {
    const lineas = hitos.map((h) => {
      const evidencia = h.fecha && h.tipo === "foto" ? ` (foto del ${h.fecha})` : "";
      return `- **${h.nombre}**: ${ETIQUETA_HITO[h.estado].toLowerCase()}${evidencia}, prometido para el ${fechaLarga(h.fecha_prometida)}.`;
    });
    const resumen = vencidos.length
      ? `Hay **${vencidos.length} etapa${vencidos.length > 1 ? "s" : ""} vencida${vencidos.length > 1 ? "s" : ""}** que la cámara no muestra.`
      : "No hay etapas vencidas sin evidencia.";
    return {
      herramientas: ["ver_cronograma"],
      texto: [`${resumen} Van ${cumplidos.length} de ${hitos.length} etapas cumplidas.`, ...lineas].join("\n"),
    };
  }

  if (ultima && primera && tema === "cambios") {
    return {
      herramientas: ["ver_observaciones"],
      texto: [
        `Entre la foto del ${primera.fecha} y la del ${ultima.fecha}, la obra pasó de ${etapa(primera)} a ${etapa(ultima)}.`,
        `Último cambio registrado: ${ultima.cambios_vs_foto_anterior} (foto del ${ultima.fecha}).`,
      ].join("\n"),
    };
  }

  if (!ultima) {
    return { herramientas: ["ver_observaciones"], texto: "Todavía no hay fotos de la cámara de obra." };
  }

  const alerta = vencidos[0]
    ? `\nOjo: **${vencidos[0].nombre}** estaba prometido para el ${fechaLarga(vencidos[0].fecha_prometida)} y la cámara no lo muestra.`
    : "";
  return {
    herramientas: ["ver_observaciones", "ver_cronograma"],
    texto: `La última foto es del ${fechaLarga(ultima.fecha)}: la obra está en **${etapa(ultima)}**. ${ultima.descripcion} (foto del ${ultima.fecha})\nVan ${cumplidos.length} de ${hitos.length} etapas del boleto cumplidas; la entrega prometida es el ${fechaLarga(proyecto.entrega_prometida)}.${alerta}`,
  };
}
