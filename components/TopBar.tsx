"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { Billetera } from "@/components/Billetera";
import { proyecto } from "@/lib/datos";
import { fechaLarga } from "@/lib/fechas";

export function TopBar() {
  const pathname = usePathname();
  const esInicio = pathname === "/";

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-line bg-bg/85 px-4 backdrop-blur sm:px-8">
      <p className="min-w-0 truncate text-sm">
        <span className="font-medium">{proyecto.obra}</span>
        <span className="text-muted"> / {proyecto.unidad.split(",")[0]}</span>
      </p>
      <div className="flex shrink-0 items-center gap-3">
        <p className="hidden text-xs text-muted tabular-nums sm:block">Al {fechaLarga(proyecto.fecha_demo)}</p>
        <Billetera />
        {!esInicio && (
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-marron px-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <MessageSquare className="size-4" strokeWidth={2.25} aria-hidden="true" />
            Preguntar
          </Link>
        )}
      </div>
    </header>
  );
}
