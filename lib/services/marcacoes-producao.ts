import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { validarQuantidadeMarcada } from "@/lib/domain/marcacao-producao"
import { podeAcessarProducao } from "@/lib/domain/permissoes"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { conflito, ErroDeNegocio, naoEncontrado, semPermissao } from "@/lib/http/erros"
import type { SalvarMarcacaoProducao } from "@/lib/schemas/marcacao-producao"
import type { PeriodoDaRequisicao } from "@/lib/schemas/producao"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export type MarcacaoProducaoData = {
  id: string
  data: ISODateString
  produtoId: string
  quantidadeProduzida: number
  atualizadoPorId: string | null
  atualizadoEm: string
}

function projetar(marcacao: {
  id: string
  data: Date
  produtoId: string
  quantidadeProduzida: number
  atualizadoPorId: string | null
  updatedAt: Date
}): MarcacaoProducaoData {
  return {
    id: marcacao.id,
    data: daDataDoBanco(marcacao.data),
    produtoId: marcacao.produtoId,
    quantidadeProduzida: marcacao.quantidadeProduzida,
    atualizadoPorId: marcacao.atualizadoPorId,
    atualizadoEm: marcacao.updatedAt.toISOString(),
  }
}

/** Marcação leve só existe sem o módulo Estoque (RF-509). */
export async function exigirMarcacaoLeveDisponivel(tenantId: string, papel: PapelMembro) {
  if (!podeAcessarProducao(papel)) throw semPermissao()
  const estoque = await prismaDoTenant(tenantId).tenantModulo.findFirst({
    where: { modulo: "ESTOQUE", ativo: true },
    select: { id: true },
  })
  if (estoque) {
    throw conflito(
      "ESTOQUE_ATIVO",
      "Com o módulo Estoque ligado, use a ordem de produção do dia para registrar o produzido.",
    )
  }
}

/** Lê marcações do período para o quadro (mapa data → produtoId → quantidade). */
export async function obterMarcacoesDoPeriodo(
  tenantId: string,
  periodo: PeriodoDaRequisicao,
): Promise<Map<ISODateString, Map<string, number>>> {
  const itens = await prismaDoTenant(tenantId).marcacaoProducao.findMany({
    where: { data: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) } },
    select: { data: true, produtoId: true, quantidadeProduzida: true },
  })
  const mapa = new Map<ISODateString, Map<string, number>>()
  for (const item of itens) {
    const data = daDataDoBanco(item.data)
    const doDia = mapa.get(data) ?? new Map<string, number>()
    doDia.set(item.produtoId, item.quantidadeProduzida)
    mapa.set(data, doDia)
  }
  return mapa
}

/** Upsert da quantidade produzida; grava auditoria de quem alterou e quando. */
export async function salvarMarcacaoProducao(
  tenantId: string,
  userId: string,
  papel: PapelMembro,
  dados: SalvarMarcacaoProducao,
): Promise<MarcacaoProducaoData> {
  await exigirMarcacaoLeveDisponivel(tenantId, papel)

  const validacao = validarQuantidadeMarcada({
    quantidade: dados.quantidade,
    quantidadePlanejada: dados.quantidadePlanejada,
    confirmarAcimaDoPlanejado: dados.confirmarAcimaDoPlanejado,
  })
  if (!validacao.ok) {
    throw new ErroDeNegocio(422, "QUANTIDADE_INVALIDA", validacao.mensagem)
  }

  const db = prismaDoTenant(tenantId)
  const produto = await db.produto.findFirst({
    where: { id: dados.produtoId, ativo: true },
    select: { id: true },
  })
  if (!produto) throw naoEncontrado("Produto")

  const data = paraDataDoBanco(dados.data)
  const existente = await db.marcacaoProducao.findUnique({
    where: { tenantId_data_produtoId: { tenantId, data, produtoId: dados.produtoId } },
  })

  const salva = existente
    ? await db.marcacaoProducao.update({
        where: { id: existente.id },
        data: {
          quantidadeProduzida: validacao.quantidade,
          atualizadoPorId: userId,
        },
      })
    : await db.marcacaoProducao.create({
        data: {
          tenantId,
          data,
          produtoId: dados.produtoId,
          quantidadeProduzida: validacao.quantidade,
          atualizadoPorId: userId,
        },
      })

  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "MarcacaoProducao",
    entidadeId: salva.id,
    acao: existente ? "ATUALIZAR" : "CRIAR",
    antes: existente
      ? { quantidadeProduzida: existente.quantidadeProduzida, atualizadoPorId: existente.atualizadoPorId }
      : undefined,
    depois: {
      data: dados.data,
      produtoId: dados.produtoId,
      quantidadeProduzida: validacao.quantidade,
      atualizadoPorId: userId,
    },
  })

  return projetar(salva)
}
