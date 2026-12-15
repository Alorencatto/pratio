import { Text } from "@astryxdesign/core/Text"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { ContagemInicialEstoque } from "@/components/onboarding/contagem-inicial-estoque"
import { listarInsumosParaContagemInicial } from "@/lib/services/contagem-inicial-estoque"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Contagem inicial de estoque" }
export const instant = false

export default function PaginaContagemInicial() {
  return (
    <Suspense fallback={<Text color="secondary">Carregando insumos…</Text>}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (contexto.papel !== "DONO" && contexto.papel !== "GERENTE") redirect("/hoje")
  const dados = await listarInsumosParaContagemInicial(contexto.tenantId, contexto.papel)
  return <ContagemInicialEstoque itens={dados.itens} estoqueAtivo={dados.estoqueAtivo} />
}
