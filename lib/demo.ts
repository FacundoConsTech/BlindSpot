import { constructora, proyecto } from "./datos";
import { ETIQUETA_ETAPA, ETIQUETA_HITO } from "./estados";
import { fechaLarga } from "./fechas";
import { cronograma, fotosOrdenadas } from "./reglas";
import { listarObservaciones } from "./store";
import type { ObservacionConFoto } from "./tipos";

// Modo demo: respuestas armadas con los datos reales del proyecto, sin llamar al modelo.
// Se usa cuando no hay ANTHROPIC_API_KEY o cuando MOCK_AI=1.

export type HerramientaDemo = "ver_cronograma" | "ver_observaciones" | "ver_constructora";

export function usarDemo() {
  return !process.env.ANTHROPIC_API_KEY || process.env.MOCK_AI === "1";
}

function normalizar(texto: string) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function etapa(obs: ObservacionConFoto) {
  return obs.etapa === "no_determinable" ? "etapa no determinable" : ETIQUETA_ETAPA[obs.etapa].toLowerCase();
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
  const q = normalizar(pregunta);

  if (q.includes("constructora") || q.includes("quien")) {
    const lineas = constructora.indicadores
      .slice(0, 4)
      .map((i) => `- **${i.agente}**: ${i.dato} (${i.origen}).`);
    return {
      herramientas: ["ver_constructora"],
      texto: [`**${constructora.nombre}**. Esto es lo que se pudo verificar:`, ...lineas].join("\n"),
    };
  }

  if (q.includes("atras") || q.includes("boleto") || q.includes("cronograma") || q.includes("hito") || q.includes("etapa") || q.includes("pasa con")) {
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

  if (ultima && primera && (q.includes("cambi") || q.includes("desde") || q.includes("avanz"))) {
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
