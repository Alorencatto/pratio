import { obterMarcaPublica } from "@/lib/services/vitrine-publica"
import { cssDaMarca } from "@/lib/domain/marca"

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params
  const marca = await obterMarcaPublica(slug)
  if (!marca) return new Response("", { status: 404 })
  return new Response(`${cssDaMarca(marca.corPrimaria, `.pratio-marca-${marca.slug}`)}\n.pratio-marca-${marca.slug} { color-scheme: light; }`, {
    headers: {
      "Content-Type": "text/css; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  })
}
