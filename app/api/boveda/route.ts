import { connection } from "next/server";
import { NextResponse } from "next/server";
import { leerBoveda } from "@/lib/boveda-rpc";

/** Estado en vivo de la bóveda de pagos por etapa, leído del contrato en Stellar testnet. */
export async function GET() {
  await connection();
  try {
    return NextResponse.json({ etapas: await leerBoveda() });
  } catch {
    return NextResponse.json({ error: "No se pudo leer el contrato en Stellar testnet." }, { status: 502 });
  }
}
