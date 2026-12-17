"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  BellRing,
  CalendarRange,
  Camera,
  Check,
  ClipboardList,
  Lock,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { constructora, proyecto } from "@/lib/datos";
import { ESTILO_HITO, ETIQUETA_ETAPA, ETIQUETA_FICHA, ETIQUETA_HITO } from "@/lib/estados";
import { fechaCorta, fechaLarga } from "@/lib/fechas";
import { fechasCitadas, PREGUNTAS } from "@/lib/preguntas";
import { alertasDe, cronograma, fotosOrdenadas } from "@/lib/reglas";
import type { Alerta, EstadoIndicador, ObservacionConFoto } from "@/lib/tipos";
import { FotoObra } from "./FotoObra";
import { Logotipo } from "./Logo";
import { MensajeMarkdown } from "./MensajeMarkdown";
import { useFotos } from "./Shell";

type Bloque = { type: string; text?: string; name?: string };
type Mensaje = { role: "user" | "assistant"; content: string | Bloque[] };
type Turno = { pregunta: string; herramientas: string[]; texto: string };

const COMO_FUNCIONA: { titulo: string; texto: string; Icono: LucideIcon }[] = [
  {
    titulo: "La cámara mira",
    texto: "Una cámara fija en la obra saca fotos todos los días. Nadie las carga a mano, ni la constructora.",
    Icono: Camera,
  },
  {
    titulo: "El agente compara",
    texto: "Un agente de IA compara cada foto con el cronograma del boleto y te avisa si un hito se atrasa.",
    Icono: ClipboardList,
  },
  {
    titulo: "El pago espera la prueba",
    texto: "El pago de cada hito queda retenido en Stellar y se libera solo cuando la cámara prueba el avance.",
    Icono: Lock,
  },
];

const PASOS: Record<string, { texto: string; Icono: LucideIcon }> = {
  ver_observaciones: { texto: "Miró las fotos de la cámara", Icono: Camera },
  ver_cronograma: { texto: "Revisó el cronograma del boleto", Icono: CalendarRange },
  ver_constructora: { texto: "Consultó la ficha de la constructora", Icono: ClipboardList },
};

const COLOR_FICHA: Record<EstadoIndicador, string> = {
  sin_alertas: "text-ok",
  alerta: "text-vencido",
  no_determinable: "text-muted",
};

function turnosDe(messages: Mensaje[]): Turno[] {
  const turnos: Turno[] = [];
  for (const mensaje of messages) {
    if (mensaje.role === "user") {
      if (typeof mensaje.content === "string") {
        turnos.push({ pregunta: mensaje.content, herramientas: [], texto: "" });
      }
      continue;
    }
    const turno = turnos.at(-1);
    if (!turno || !Array.isArray(mensaje.content)) continue;
    for (const bloque of mensaje.content) {
      if (bloque.type === "tool_use" && bloque.name && !turno.herramientas.includes(bloque.name)) {
        turno.herramientas.push(bloque.name);
      }
      if (bloque.type === "text" && bloque.text) {
        turno.texto = turno.texto ? `${turno.texto}\n${bloque.text}` : bloque.text;
      }
    }
  }
  return turnos;
}

function textoNovedad(alerta: Alerta) {
  if (alerta.tipo === "vencido") {
    return `${alerta.nombre}: estaba prometido para el ${fechaLarga(alerta.fecha)} y la cámara no lo muestra.`;
  }
  if (alerta.tipo === "silencio") {
    return `La cámara no registra cambios hace ${alerta.dias} días (última foto del ${fechaLarga(alerta.fecha)}).`;
  }
  return "Todavía no hay fotos de la cámara de obra.";
}

function preguntaNovedad(alerta: Alerta) {
  if (alerta.tipo === "vencido") return `¿Qué pasa con "${alerta.nombre}"?`;
  if (alerta.tipo === "silencio") return "¿Por qué no hay cambios en la obra?";
  return "¿Cómo viene la obra?";
}

function TarjetaFoto({ obs }: { obs: ObservacionConFoto }) {
  const etapa = obs.etapa === "no_determinable" ? "Etapa no determinable" : ETIQUETA_ETAPA[obs.etapa];
  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="relative aspect-[16/10] bg-subtle">
        <FotoObra obs={obs} />
        <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs font-medium text-white tabular-nums backdrop-blur">
          CAM 04 · {fechaCorta(obs.fecha)}
        </span>
      </div>
      <figcaption className="flex flex-col gap-1 p-3">
        <p className="text-xs font-medium text-marron">
          {etapa}
          {(obs.pisos_con_estructura_visibles ?? 0) > 0
            ? ` · ${obs.pisos_con_estructura_visibles} ${obs.pisos_con_estructura_visibles === 1 ? "piso" : "pisos"} de estructura`
            : ""}
        </p>
        <p className="line-clamp-3 text-sm leading-snug">{obs.descripcion}</p>
      </figcaption>
    </figure>
  );
}

function TarjetaCronograma({ fotos }: { fotos: ObservacionConFoto[] }) {
  const hitos = cronograma(fotos);
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <p className="flex items-center gap-2 text-xs font-semibold">
          <CalendarRange className="size-4 text-muted" aria-hidden="true" />
          Cronograma del boleto
        </p>
        <Link href="/obra" className="text-xs text-muted underline-offset-4 hover:text-fg hover:underline">
          Ver en Obra
        </Link>
      </div>
      <ul className="divide-y divide-line">
        {hitos.map((hito) => (
          <li key={hito.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="min-w-0 truncate">{hito.nombre}</span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-muted tabular-nums">{fechaCorta(hito.fecha_prometida)}</span>
              <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${ESTILO_HITO[hito.estado].badge}`}>
                {ETIQUETA_HITO[hito.estado]}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TarjetaConstructora() {
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <p className="flex items-center gap-2 text-xs font-semibold">
          <ShieldCheck className="size-4 text-muted" aria-hidden="true" />
          {constructora.nombre}
        </p>
        <Link href="/filtro" className="text-xs text-muted underline-offset-4 hover:text-fg hover:underline">
          Ver en Filtro
        </Link>
      </div>
      <ul className="divide-y divide-line">
        {constructora.indicadores.slice(0, 4).map((indicador) => (
          <li key={indicador.id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="block text-xs text-muted">{indicador.agente}</span>
              {indicador.dato}
            </span>
            <span className={`shrink-0 text-xs font-medium ${COLOR_FICHA[indicador.estado]}`}>
              {ETIQUETA_FICHA[indicador.estado]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RespuestaAgente({ turno, fotos }: { turno: Turno; fotos: ObservacionConFoto[] }) {
  const citadas = fechasCitadas(turno.texto)
    .map((fecha) => fotos.find((foto) => foto.fecha === fecha))
    .filter((foto): foto is ObservacionConFoto => Boolean(foto))
    .slice(0, 2);

  return (
    <div className="flex">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {turno.herramientas.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {turno.herramientas.map((nombre) => {
              const paso = PASOS[nombre];
              if (!paso) return null;
              return (
                <li
                  key={nombre}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2.5 py-1 text-xs text-muted"
                >
                  <Check className="size-3.5 text-ok" aria-hidden="true" />
                  {paso.texto}
                </li>
              );
            })}
          </ul>
        )}
        <MensajeMarkdown texto={turno.texto} />
        {citadas.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {citadas.map((obs) => (
              <TarjetaFoto key={obs.fecha} obs={obs} />
            ))}
          </div>
        )}
        {turno.herramientas.includes("ver_cronograma") && <TarjetaCronograma fotos={fotos} />}
        {turno.herramientas.includes("ver_constructora") && <TarjetaConstructora />}
      </div>
    </div>
  );
}

function Composer({
  valor,
  onCambiar,
  onEnviar,
  deshabilitado,
  autoFoco,
}: {
  valor: string;
  onCambiar: (texto: string) => void;
  onEnviar: () => void;
  deshabilitado: boolean;
  autoFoco?: boolean;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onEnviar();
      }}
      className="w-full"
    >
      <label htmlFor="pregunta" className="sr-only">
        Tu pregunta
      </label>
      <div className="flex items-end gap-2 rounded-3xl border border-line bg-surface p-2 pl-5 shadow-[0_2px_14px_rgba(20,20,20,0.04)] transition-shadow duration-300 focus-within:border-fg/15 focus-within:shadow-[0_6px_28px_rgba(20,20,20,0.08)]">
        <textarea
          id="pregunta"
          rows={1}
          value={valor}
          autoFocus={autoFoco}
          onChange={(event) => onCambiar(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onEnviar();
            }
          }}
          placeholder="Preguntale a tu obra…"
          className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2 text-[15px] outline-none! placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={deshabilitado || !valor.trim()}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fg text-white transition-all duration-200 hover:scale-105 disabled:bg-line disabled:text-muted disabled:hover:scale-100"
        >
          <ArrowUp className="size-4" aria-hidden="true" />
          <span className="sr-only">Enviar</span>
        </button>
      </div>
    </form>
  );
}

export function Asistente() {
  const fotos = fotosOrdenadas(useFotos());
  const novedad = alertasDe(cronograma(fotos), fotos)[0];
  const ultima = fotos.at(-1);

  const [pregunta, setPregunta] = useState("");
  const [messages, setMessages] = useState<Mensaje[]>([]);
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(false);
  const final = useRef<HTMLDivElement>(null);
  const turnos = turnosDe(messages);

  useEffect(() => {
    final.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turnos.length, pendiente]);

  async function enviar(texto: string) {
    const limpio = texto.trim();
    if (!limpio || pendiente) return;
    const siguiente: Mensaje[] = [...messages, { role: "user", content: limpio }];
    setPregunta("");
    setPendiente(limpio);
    setError("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: siguiente }),
      });
      const data = (await res.json()) as { messages?: Mensaje[]; error?: string; demo?: boolean };
      if (!res.ok || !data.messages) {
        setError(data.error || "No pude responder ahora.");
        return;
      }
      setDemo(Boolean(data.demo));
      setMessages(data.messages);
    } catch (causa) {
      console.error(causa);
      setError("No pude responder ahora.");
    } finally {
      setPendiente(null);
    }
  }

  const vacio = turnos.length === 0 && !pendiente;

  if (vacio) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
        <div className="animar-entrada flex flex-col items-center gap-4 text-center">
          <Logotipo className="text-[22px]" />
          <h1 className="text-balance text-[2rem] font-normal tracking-tight sm:text-[2.6rem]">
            ¿Qué querés saber de tu obra?
          </h1>
          <p className="max-w-lg text-pretty text-[15px] leading-relaxed text-fg/75">
            Blind Spot sigue tu departamento en pozo con una cámara fija en la obra y te dice cómo viene
            comparado con lo que prometió el boleto.
          </p>
          <p className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
            Obra de ejemplo: {proyecto.obra} · {proyecto.unidad.split(",")[0]}
            {ultima ? ` · última foto el ${fechaLarga(ultima.fecha)}` : ""}. Preguntale como si fuera tu depto.
          </p>
        </div>

        {novedad && (
          <button
            type="button"
            onClick={() => enviar(preguntaNovedad(novedad))}
            className="flex w-full items-start gap-3 rounded-xl border border-vencido/30 bg-vencido-bg px-4 py-3 text-left transition-colors hover:border-vencido/60"
          >
            <BellRing className="mt-0.5 size-4 shrink-0 text-vencido" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-vencido">Novedad de hoy</span>
              <span className="text-sm">{textoNovedad(novedad)}</span>
            </span>
          </button>
        )}

        <Composer
          valor={pregunta}
          onCambiar={setPregunta}
          onEnviar={() => enviar(pregunta)}
          deshabilitado={Boolean(pendiente)}
          autoFoco
        />

        <ul className="grid w-full gap-2 sm:grid-cols-2">
          {PREGUNTAS.map((sugerida, indice) => (
            <li key={sugerida} className="animar-entrada" style={{ animationDelay: `${120 + indice * 60}ms` }}>
              <button
                type="button"
                onClick={() => enviar(sugerida)}
                className="w-full rounded-2xl border border-line bg-surface px-4 py-3 text-left text-sm text-fg/80 transition-all duration-200 hover:-translate-y-0.5 hover:border-fg/15 hover:text-fg hover:shadow-[0_4px_16px_rgba(20,20,20,0.05)]"
              >
                {sugerida}
              </button>
            </li>
          ))}
        </ul>
        {error && <p className="text-sm text-vencido">{error}</p>}

        <section aria-labelledby="como-funciona" className="flex w-full flex-col gap-3 border-t border-line pt-6">
          <h2 id="como-funciona" className="text-xs font-semibold uppercase tracking-wide text-muted">
            Cómo funciona
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {COMO_FUNCIONA.map(({ titulo, texto, Icono }, indice) => (
              <li key={titulo} className="flex flex-col gap-1.5">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Icono className="size-4 text-marron" aria-hidden="true" />
                  {indice + 1}. {titulo}
                </span>
                <span className="text-pretty text-xs leading-relaxed text-muted">{texto}</span>
              </li>
            ))}
          </ol>
          <Link href="/obra" className="self-start text-sm font-medium text-marron underline-offset-2 hover:underline">
            Ver la obra de ejemplo →
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 pb-40 pt-8" aria-live="polite">
        {demo && (
          <p className="self-center rounded-full border border-line px-3 py-1 text-xs text-muted">
            Modo demo: respuestas armadas con los datos de la obra, sin IA
          </p>
        )}
        {turnos.map((turno, indice) => (
          <div key={indice} className="animar-entrada flex flex-col gap-6">
            <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-subtle px-4 py-2.5 text-[15px]">
              {turno.pregunta}
            </p>
            {turno.texto && <RespuestaAgente turno={turno} fotos={fotos} />}
          </div>
        ))}
        {pendiente && (
          <div className="flex flex-col gap-6">
            <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-subtle px-4 py-2.5 text-[15px]">
              {pendiente}
            </p>
            <div className="animar-entrada flex items-center gap-3 text-sm text-muted">
              <span className="flex gap-1" aria-hidden="true">
                {[0, 1, 2].map((punto) => (
                  <span
                    key={punto}
                    className="animar-respirar size-1.5 rounded-full bg-marron"
                    style={{ animationDelay: `${punto * 180}ms` }}
                  />
                ))}
              </span>
              Revisando la cámara y el cronograma…
            </div>
          </div>
        )}
        {error && <p className="text-sm text-vencido">{error}</p>}
        <div ref={final} />
      </div>

      <div className="sticky bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-4 pb-6 pt-10">
        <div className="mx-auto w-full max-w-3xl">
          <Composer
            valor={pregunta}
            onCambiar={setPregunta}
            onEnviar={() => enviar(pregunta)}
            deshabilitado={Boolean(pendiente)}
          />
          <p className="mt-2 text-center text-xs text-muted">
            Las respuestas citan la foto de la que salen. No es asesoramiento legal ni financiero.
          </p>
        </div>
      </div>
    </div>
  );
}
