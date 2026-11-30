import { NextResponse } from "next/server"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { obterVitrinePublica } from "@/lib/services/vitrine-publica"

interface Params extends Record<string, string> { slug: string }
export const GET = rota<Params>(async ({ params }) => {
  const vitrine = await obterVitrinePublica(params.slug)
  if (!vitrine) throw naoEncontrado("Vitrine")
  return NextResponse.json(vitrine)
})
