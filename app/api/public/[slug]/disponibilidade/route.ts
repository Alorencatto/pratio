import { NextResponse } from "next/server"
import { ehDataValida } from "@/lib/domain/datas"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { obterDisponibilidadePublica } from "@/lib/services/vitrine-publica"

interface Params extends Record<string, string> { slug: string }
export const GET = rota<Params>(async ({ request, params }) => {
  const data = new URL(request.url).searchParams.get("data") ?? ""
  if (!ehDataValida(data)) throw new ErroDeNegocio(422, "DATA_INVALIDA", "Informe uma data válida.")
  const disponibilidade = await obterDisponibilidadePublica(params.slug, data)
  if (!disponibilidade) throw naoEncontrado("Cardápio para essa data")
  return NextResponse.json(disponibilidade)
})
