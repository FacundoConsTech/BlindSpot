import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import datos from "../data/boveda.json";
import { hashDeFoto, normalizar, resumen } from "./boveda";

test("normaliza lo que devuelve el contrato: stroops a XLM y la foto de la evidencia", () => {
  const hash = Object.keys(datos.fotos)[1];
  const [etapa] = normalizar([
    {
      nombre: "Estructura: primera losa",
      monto: BigInt(1_000_000_000),
      depositado: BigInt(1_000_000_000),
      liberado: BigInt(400_000_000),
      vence: BigInt(1_806_548_340),
      estado: ["Fondeado"],
      evidencia: Uint8Array.from(Buffer.from(hash, "hex")),
    },
  ]);
  assert.equal(etapa.monto, 100);
  assert.equal(etapa.liberado, 40);
  assert.equal(etapa.estado, "Fondeado");
  assert.equal(etapa.evidencia, hash);
  assert.equal(etapa.fotoEvidencia, "2026-04-28");
  // 31/3/2027 23:59 en Argentina (UTC-3).
  assert.equal(etapa.vence, "2027-04-01T02:59:00.000Z");
  assert.ok(etapa.movimientos.length > 0);
});

test("una etapa sin evidencia no tiene foto", () => {
  const [etapa] = normalizar([
    { nombre: "Mampostería", monto: BigInt(600_000_000), depositado: BigInt(400_000_000), liberado: BigInt(0), vence: BigInt(1), estado: "Pendiente", evidencia: null },
  ]);
  assert.equal(etapa.evidencia, null);
  assert.equal(etapa.fotoEvidencia, null);
  assert.equal(etapa.depositado, 40);
});

test("cada hash de evidencia es el SHA-256 de su foto de la obra", () => {
  for (const [hash, fecha] of Object.entries(datos.fotos)) {
    const foto = readFileSync(join(process.cwd(), "public", "obra", `${fecha}.jpeg`));
    assert.equal(createHash("sha256").update(foto).digest("hex"), hash, fecha);
  }
});

test("resumen suma lo pagado, lo retenido, lo que falta y lo devuelto", () => {
  const etapas = normalizar([
    // Pagada en dos partes: 100 liberados.
    { nombre: "Estructura", monto: BigInt(1_000_000_000), depositado: BigInt(1_000_000_000), liberado: BigInt(1_000_000_000), vence: BigInt(1), estado: ["Liberado"] },
    // En cuotas: 40 retenidos y 20 por pagar.
    { nombre: "Mampostería", monto: BigInt(600_000_000), depositado: BigInt(400_000_000), liberado: BigInt(0), vence: BigInt(1), estado: ["Pendiente"] },
    // Vencida: los 10 de la cuota volvieron; no cuenta como "falta pagar".
    { nombre: "Instalaciones", monto: BigInt(300_000_000), depositado: BigInt(0), liberado: BigInt(0), vence: BigInt(1), estado: ["Devuelto"] },
  ]);
  assert.deepEqual(resumen(etapas), { pagado: 100, retenido: 40, faltaPagar: 20, devuelto: 10 });
});

test("una liberación parcial cuenta como pagada y el resto sigue retenido", () => {
  const etapas = normalizar([
    { nombre: "Estructura", monto: BigInt(1_000_000_000), depositado: BigInt(1_000_000_000), liberado: BigInt(400_000_000), vence: BigInt(1), estado: ["Fondeado"] },
  ]);
  assert.deepEqual(resumen(etapas), { pagado: 40, retenido: 60, faltaPagar: 0, devuelto: 0 });
});

test("hashDeFoto devuelve la huella registrada de cada foto", () => {
  assert.equal(hashDeFoto("2026-04-28"), "2e717369ff3c4b135735866001bf185f2583542d8c0ca7bad8596529e78272fc");
  assert.equal(hashDeFoto("2026-01-01"), null);
});
