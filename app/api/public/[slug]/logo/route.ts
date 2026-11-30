import { readFile } from "node:fs/promises"

import { env } from "@/lib/config/env"
import { caminhoLocalDoLogo } from "@/lib/storage/logos"
import { obterLogoPublico } from "@/lib/services/vitrine-publica"

/** No desenvolvimento, a URL pública do logo é resolvida por slug e só serve o logo atual do tenant. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params
  const logo = await obterLogoPublico(slug)
  if (!logo?.logoChave || env().NODE_ENV === "production") return new Response(null, { status: 404 })
  const caminho = caminhoLocalDoLogo(logo.id, logo.logoChave.split("/").at(-1) ?? "")
  if (!caminho) return new Response(null, { status: 404 })
  try {
    const logo = await readFile(caminho)
    return new Response(logo, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
