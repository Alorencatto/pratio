import { ELEGIVEL_TODOS, valorUnitarioBaseCentavos } from "@/lib/domain/pacote"
import { podeGerenciarModelosDePacote, podeOperarPacotes } from "@/lib/domain/permissoes"
import type { Prisma } from "@/lib/generated/prisma/client"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado, semPermissao } from "@/lib/http/erros"
import type { DadosModeloPacote } from "@/lib/schemas/pacote"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

export function exigirGestaoDeModelosPacote(papel: PapelMembro) {
  if (!podeGerenciarModelosDePacote(papel)) throw semPermissao()
}

export function exigirOperacaoDePacote(papel: PapelMembro) {
  if (!podeOperarPacotes(papel)) throw semPermissao()
}

const includeModelo = {
  produtos: { select: { produtoId: true, produto: { select: { id: true, nome: true } } } },
  categorias: { select: { categoriaId: true, categoria: { select: { id: true, nome: true } } } },
} as const

function projetarModelo(m: {
  id: string
  nome: string
  quantidadeUnidades: number
  precoCentavos: number
  validadeDias: number | null
  todosProdutos: boolean
  todasCategorias: boolean
  ativo: boolean
  createdAt: Date
  updatedAt: Date
  produtos: { produtoId: string; produto: { id: string; nome: string } }[]
  categorias: { categoriaId: string; categoria: { id: string; nome: string } }[]
}) {
  return {
    id: m.id,
    nome: m.nome,
    quantidadeUnidades: m.quantidadeUnidades,
    precoCentavos: m.precoCentavos,
    validadeDias: m.validadeDias,
    todosProdutos: m.todosProdutos,
    todasCategorias: m.todasCategorias,
    ativo: m.ativo,
    produtoIds: m.todosProdutos ? [ELEGIVEL_TODOS] : m.produtos.map((p) => p.produtoId),
    categoriaIds: m.todasCategorias ? [ELEGIVEL_TODOS] : m.categorias.map((c) => c.categoriaId),
    produtos: m.produtos.map((p) => p.produto),
    categorias: m.categorias.map((c) => c.categoria),
    valorUnitarioCentavos: valorUnitarioBaseCentavos(m.precoCentavos, m.quantidadeUnidades),
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  }
}

async function validarElegiveis(
  tenantId: string,
  produtoIds: string[],
  categoriaIds: string[],
  todosProdutos: boolean,
  todasCategorias: boolean,
) {
  const db = prismaDoTenant(tenantId)
  if (!todosProdutos && produtoIds.length) {
    const n = await db.produto.count({ where: { id: { in: produtoIds }, ativo: true } })
    if (n !== new Set(produtoIds).size) {
      throw new ErroDeNegocio(422, "PRODUTO_INVALIDO", "Um ou mais produtos elegíveis não existem ou estão inativos.")
    }
  }
  if (!todasCategorias && categoriaIds.length) {
    const n = await db.categoria.count({ where: { id: { in: categoriaIds }, tipo: "PRODUTO" } })
    if (n !== new Set(categoriaIds).size) {
      throw new ErroDeNegocio(422, "CATEGORIA_INVALIDA", "Uma ou mais categorias elegíveis são inválidas.")
    }
  }
}

async function sincronizarElegiveisDoModelo(
  tx: TransacaoDoTenant,
  tenantId: string,
  modeloPacoteId: string,
  dados: Pick<DadosModeloPacote, "produtoIds" | "categoriaIds" | "todosProdutos" | "todasCategorias">,
) {
  await tx.modeloPacoteProduto.deleteMany({ where: { modeloPacoteId } })
  await tx.modeloPacoteCategoria.deleteMany({ where: { modeloPacoteId } })
  if (!dados.todosProdutos && dados.produtoIds.length) {
    await tx.modeloPacoteProduto.createMany({
      data: dados.produtoIds.map((produtoId) => ({ tenantId, modeloPacoteId, produtoId })),
    })
  }
  if (!dados.todasCategorias && dados.categoriaIds.length) {
    await tx.modeloPacoteCategoria.createMany({
      data: dados.categoriaIds.map((categoriaId) => ({ tenantId, modeloPacoteId, categoriaId })),
    })
  }
}

export async function listarModelosPacote(
  tenantId: string,
  filtros: { busca?: string; ativos: "true" | "false" | "todos"; cursor?: string; limite: number },
) {
  const db = prismaDoTenant(tenantId)
  const where: Prisma.ModeloPacoteWhereInput = {
    ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" } } : {}),
    ...(filtros.ativos === "todos" ? {} : { ativo: filtros.ativos === "true" }),
  }
  const linhas = await db.modeloPacote.findMany({
    where,
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    include: includeModelo,
  })
  const pagina = linhas.slice(0, filtros.limite)
  return {
    itens: pagina.map(projetarModelo),
    proximoCursor: linhas.length > filtros.limite ? pagina.at(-1)!.id : null,
  }
}

export async function obterModeloPacote(tenantId: string, id: string) {
  const m = await prismaDoTenant(tenantId).modeloPacote.findFirst({ where: { id }, include: includeModelo })
  if (!m) throw naoEncontrado("Modelo de pacote")
  return projetarModelo(m)
}

export async function criarModeloPacote(tenantId: string, userId: string, dados: DadosModeloPacote) {
  await validarElegiveis(tenantId, dados.produtoIds, dados.categoriaIds, dados.todosProdutos, dados.todasCategorias)
  const db = prismaDoTenant(tenantId)
  const criado = await db.$transaction(async (tx) => {
    const modelo = await tx.modeloPacote.create({
      data: {
        tenantId,
        nome: dados.nome,
        quantidadeUnidades: dados.quantidadeUnidades,
        precoCentavos: dados.precoCentavos,
        validadeDias: dados.validadeDias ?? null,
        todosProdutos: dados.todosProdutos,
        todasCategorias: dados.todasCategorias,
        ativo: dados.ativo,
      },
    })
    await sincronizarElegiveisDoModelo(tx, tenantId, modelo.id, dados)
    return tx.modeloPacote.findFirstOrThrow({ where: { id: modelo.id }, include: includeModelo })
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "ModeloPacote",
    entidadeId: criado.id,
    acao: "CRIAR",
    depois: { nome: criado.nome, precoCentavos: criado.precoCentavos, quantidadeUnidades: criado.quantidadeUnidades },
  })
  return projetarModelo(criado)
}

export async function atualizarModeloPacote(tenantId: string, userId: string, id: string, dados: DadosModeloPacote) {
  const db = prismaDoTenant(tenantId)
  const atual = await db.modeloPacote.findFirst({ where: { id } })
  if (!atual) throw naoEncontrado("Modelo de pacote")
  await validarElegiveis(tenantId, dados.produtoIds, dados.categoriaIds, dados.todosProdutos, dados.todasCategorias)
  const atualizado = await db.$transaction(async (tx) => {
    await tx.modeloPacote.update({
      where: { id },
      data: {
        nome: dados.nome,
        quantidadeUnidades: dados.quantidadeUnidades,
        precoCentavos: dados.precoCentavos,
        validadeDias: dados.validadeDias ?? null,
        todosProdutos: dados.todosProdutos,
        todasCategorias: dados.todasCategorias,
        ativo: dados.ativo,
      },
    })
    await sincronizarElegiveisDoModelo(tx, tenantId, id, dados)
    return tx.modeloPacote.findFirstOrThrow({ where: { id }, include: includeModelo })
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "ModeloPacote",
    entidadeId: id,
    acao: "ATUALIZAR",
    antes: { nome: atual.nome, ativo: atual.ativo },
    depois: { nome: atualizado.nome, ativo: atualizado.ativo },
  })
  return projetarModelo(atualizado)
}

export async function desativarModeloPacote(tenantId: string, userId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  const atual = await db.modeloPacote.findFirst({ where: { id } })
  if (!atual) throw naoEncontrado("Modelo de pacote")
  if (!atual.ativo) return projetarModelo(await db.modeloPacote.findFirstOrThrow({ where: { id }, include: includeModelo }))
  const atualizado = await db.modeloPacote.update({
    where: { id },
    data: { ativo: false },
    include: includeModelo,
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "ModeloPacote",
    entidadeId: id,
    acao: "DESATIVAR",
    antes: { ativo: true },
    depois: { ativo: false },
  })
  return projetarModelo(atualizado)
}
