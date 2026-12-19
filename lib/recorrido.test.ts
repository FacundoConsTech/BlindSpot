import assert from "node:assert/strict";
import { test } from "node:test";
import { cronograma } from "./datos";
import { pruebaDeEtapa } from "./pruebas";
import { PROXIMOS, PUNTOS } from "./recorrido";

test("los puntos del recorrido son únicos y caen dentro de la planta", () => {
  assert.equal(new Set(PUNTOS.map((p) => p.id)).size, PUNTOS.length);
  for (const p of PUNTOS) {
    assert.ok(p.x > 0 && p.x < 300 && p.y > 0 && p.y < 200, p.nombre);
    assert.ok(p.revisa.length > 0 && p.confirma.length > 0, p.nombre);
  }
});

test("cada recorrido se hace antes de que empiece la tarea que tapa lo que hay que ver", () => {
  const inicio = (id: string) => cronograma.find((t) => t.id === id)!.inicio;
  const fecha = (id: string) => PROXIMOS.find((r) => r.id === id)!.fecha;
  assert.equal(PROXIMOS.length, 3);
  assert.ok(fecha("sanitarias") <= inicio("contrapisos"));
  assert.ok(fecha("electrica") <= inicio("revoques"));
});

test("las instalaciones no dependen de la cámara fija", () => {
  assert.equal(pruebaDeEtapa(0), "camara");
  assert.equal(pruebaDeEtapa(1), "ambas");
  assert.equal(pruebaDeEtapa(2), "recorrido");
});
