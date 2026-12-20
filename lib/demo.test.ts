import assert from "node:assert/strict";
import { test } from "node:test";
import type { EtapaBoveda } from "./boveda";
import { respuestaDemo, temaDe, textoBoveda } from "./demo";
import { PREGUNTAS } from "./preguntas";

test("cada pregunta va al tema que corresponde", () => {
  const casos: [string, ReturnType<typeof temaDe>][] = [
    ["¿Cuánto pagué hasta ahora?", "boveda"],
    ["¿Qué pasa si una etapa vence?", "boveda"],
    ["¿Me devuelven la plata?", "boveda"],
    ["¿Quién hace el recorrido 360?", "recorrido"],
    ["¿Cómo se ven las instalaciones?", "recorrido"],
    ["¿Quién es la constructora?", "constructora"],
    ["¿Estamos atrasados respecto del boleto?", "cronograma"],
    ['¿Qué pasa con "Instalaciones sanitarias"?', "cronograma"],
    ["¿Qué cambió desde febrero?", "cambios"],
    ["¿Cómo viene la obra?", "general"],
  ];
  for (const [pregunta, tema] of casos) assert.equal(temaDe(pregunta), tema, pregunta);
});

test("las preguntas sugeridas cubren todos los temas", () => {
  assert.equal(new Set(PREGUNTAS.map(temaDe)).size, 6);
});

test("la respuesta de la bóveda dice qué pasó con la plata de cada etapa", () => {
  const base = { vence: "2027-04-01T02:59:00.000Z", evidencia: null, fotoEvidencia: null, movimientos: [] };
  const etapas: EtapaBoveda[] = [
    { ...base, id: 0, nombre: "Estructura", monto: 100, depositado: 100, liberado: 100, estado: "Liberado" },
    { ...base, id: 1, nombre: "Mampostería", monto: 60, depositado: 40, liberado: 0, estado: "Pendiente" },
  ];
  const texto = textoBoveda(etapas);
  assert.match(texto, /cobró \*\*100 XLM\*\* y hay \*\*40 XLM retenidos\*\*/);
  assert.match(texto, /pagaste 40 de 60 XLM/);
  assert.match(texto, /plata de prueba/);
});

test("la respuesta del recorrido aclara que todavía no se hizo ninguno", async () => {
  const { herramientas, texto } = await respuestaDemo("¿Cómo se controla lo de adentro?");
  assert.deepEqual(herramientas, ["ver_recorrido"]);
  assert.match(texto, /Todavía no se hizo ninguno/);
  assert.match(texto, /nunca la constructora/);
});
