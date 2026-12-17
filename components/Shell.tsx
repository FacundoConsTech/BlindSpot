"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { ObservacionConFoto } from "@/lib/tipos";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

const FotosCtx = createContext<ObservacionConFoto[]>([]);

export function useFotos() {
  return useContext(FotosCtx);
}

// En pantallas grandes la barra lateral arranca abierta, como en los chats de IA.
const PANTALLA_GRANDE = "(min-width: 1024px)";

function suscribirPantalla(aviso: () => void) {
  const consulta = window.matchMedia(PANTALLA_GRANDE);
  consulta.addEventListener("change", aviso);
  return () => consulta.removeEventListener("change", aviso);
}

export function Shell({ children, fotos }: { children: ReactNode; fotos: ObservacionConFoto[] }) {
  const pathname = usePathname();
  const esInicio = pathname === "/";
  const esGrande = useSyncExternalStore(
    suscribirPantalla,
    () => window.matchMedia(PANTALLA_GRANDE).matches,
    () => false,
  );
  // null = todavía no la tocó: sigue al tamaño de pantalla. Después manda lo que eligió.
  const [eleccion, setEleccion] = useState<boolean | null>(null);
  const expandido = eleccion ?? esGrande;

  useEffect(() => {
    if (!expandido) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setEleccion(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expandido]);

  return (
    <FotosCtx.Provider value={fotos}>
      <Sidebar expandido={expandido} onAlternar={() => setEleccion(!expandido)} />
      <div
        className={`flex min-h-screen flex-col pl-14 transition-[padding] duration-200 ${expandido ? "md:pl-56" : ""}`}
      >
        <TopBar />
        {esInicio ? (
          <main id="contenido" className="flex flex-1 flex-col">
            {children}
          </main>
        ) : (
          <>
            <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
              {children}
            </main>
            <footer className="border-t border-line px-4 py-4 text-center text-xs text-muted sm:px-8">
              Obra, constructora y fotos de demo son ficticios. No es asesoramiento legal ni financiero.
            </footer>
          </>
        )}
      </div>
    </FotosCtx.Provider>
  );
}
