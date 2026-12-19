/** Con qué se confirma cada etapa: lo exterior lo ve la cámara fija; lo interior, el recorrido 360. */
export type Prueba = "camara" | "recorrido" | "ambas";

export const ETIQUETA_PRUEBA: Record<Prueba, string> = {
  camara: "Cámara fija",
  recorrido: "Recorrido 360",
  ambas: "Cámara + recorrido 360",
};

/** Por id de etapa en el contrato de la bóveda. */
const PRUEBA_BOVEDA: Record<number, Prueba> = {
  0: "camara",
  1: "ambas",
  2: "recorrido",
};

export function pruebaDeEtapa(id: number): Prueba {
  return PRUEBA_BOVEDA[id] ?? "camara";
}
