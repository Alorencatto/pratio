import { listarLotesDeEstoque } from "@/lib/services/consulta-de-lotes"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { PainelDeEstoque } from "@/components/estoque/painel-de-estoque"
import { Carregando } from "@/components/shell/carregando"
import { hojeNoFuso } from "@/lib/domain/datas"
import { podeAcessarEstoque, podeVerCusto } from "@/lib/domain/permissoes"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { listarComprasRegistradas } from "@/lib/services/compras-registradas"
import {
  listarEstoqueDeInsumos,
  obterItemDeEstoqueInsumo,
} from "@/lib/services/estoque-insumos"
import {
  listarEstoqueDeProdutos,
  obterItemDeEstoqueProduto,
} from "@/lib/services/estoque-produtos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Estoque" }

export default function EstoquePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!contexto.modulos.includes("ESTOQUE") || !podeAcessarEstoque(contexto.papel)) {
    redirect("/hoje")
  }

  const params = await searchParams
  const tipo = params.tipo === "PRODUTOS" ? "PRODUTOS" : "INSUMOS"
  const busca = typeof params.busca === "string" ? params.busca : undefined
  const situacao = params.situacao === "abaixo" ? "abaixo" as const : "todos" as const
  const itemId = typeof params.item === "string" ? params.item : undefined

  const filtrosLista = { busca, situacao, limite: LIMITE_PADRAO_LISTA }
  const [inicialInsumos, inicialProdutos] = await Promise.all([
    listarEstoqueDeInsumos(contexto.tenantId, filtrosLista),
    listarEstoqueDeProdutos(contexto.tenantId, filtrosLista),
  ])

  let itemInicial = null
  if (itemId) {
    try {
      itemInicial = tipo === "PRODUTOS"
        ? await obterItemDeEstoqueProduto(contexto.tenantId, itemId)
        : await obterItemDeEstoqueInsumo(contexto.tenantId, itemId)
    } catch {
      itemInicial = null
    }
  }

  const db = prismaDoTenant(contexto.tenantId)
  const negocio = await db.tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { timezone: true } })
  const hoje = hojeNoFuso(negocio.timezone)
  const lotes = await listarLotesDeEstoque(contexto.tenantId, hoje, itemInicial && itemId
    ? { id: itemId, produto: tipo === "PRODUTOS" }
    : undefined)
  const estoque = {
    inicialInsumos, inicialProdutos, itemInicial, lotes,
    podeImprimirLotes: contexto.modulos.includes("NUTRICAO"),
  }
  if (!podeVerCusto(contexto.papel)) return <PainelDeEstoque {...estoque} />

  const [fornecedores, insumosCompra, compras] = await Promise.all([
    db.fornecedor.findMany({
      where: { ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
    listarEstoqueDeInsumos(contexto.tenantId, { limite: 100 }),
    listarComprasRegistradas(contexto.tenantId),
  ])

  return <PainelDeEstoque {...estoque} compras={{ hoje, fornecedores, inicial: compras, insumos: insumosCompra.itens }} />
}
