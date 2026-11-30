import { connection } from "next/server"

import { verificarSaude } from "@/lib/services/plataforma/saude"

export async function GET() {
  // Nunca servir de cache: o healthcheck precisa refletir o estado atual.
  await connection()
  const saude = await verificarSaude()
  return Response.json(saude, {
    status: saude.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  })
}
