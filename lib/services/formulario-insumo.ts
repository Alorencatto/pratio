import type { Prisma } from "@/lib/generated/prisma/client"

import { custoPorUnidadeBase } from "@/lib/domain/insumo"
import { paraUnidadeBase, unidadeBaseDe } from "@/lib/domain/conversao-unidades"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosFormularioInsumo } from "@/lib/schemas/formulario-insumo"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { marcarCalculosNutricionaisDesatualizadosPorInsumos, recalcularDependentesDoInsumo } from "@/lib/services/nutricao"
import { recalcularCascata } from "@/lib/services/cascata"
import { variacaoDePreco } from "@/lib/domain/variacao-de-preco"
import { garantirCatalogoNutricional } from "@/lib/services/plataforma/catalogo-nutricional"

type OpcoesDoFormulario = { permiteNutricao?: boolean }

function medidaOuNula(valor: string | null) {
  return valor ? Number(valor) : null
}

async function validarCadastro(tx: Prisma.TransactionClient, dados: DadosFormularioInsumo["cadastro"], id?: string) {
  const nomeExistente = await tx.insumo.findFirst({ where: { nome: dados.nome, ...(id ? { id: { not: id } } : {}) }, select: { id: true } })
  if (nomeExistente) throw conflito("NOME_EM_USO", "Já existe um insumo com esse nome.")
  if (dados.categoriaId && !await tx.categoria.findFirst({ where: { id: dados.categoriaId, tipo: "INSUMO" }, select: { id: true } })) {
    throw new ErroDeNegocio(422, "CATEGORIA_INVALIDA", "A categoria escolhida não existe.")
  }
}

async function persistirFornecedor(
  tx: Prisma.TransactionClient,
  tenantId: string,
  fornecedor: DadosFormularioInsumo["fornecedor"],
) {
  if (!fornecedor) return null
  const dados = { nome: fornecedor.nome, telefone: fornecedor.telefone, observacoes: fornecedor.observacoes, ativo: fornecedor.ativo }
  if (!fornecedor.id) return tx.fornecedor.create({ data: { tenantId, ...dados }, select: { id: true, nome: true } })
  const atual = await tx.fornecedor.findFirst({ where: { id: fornecedor.id }, select: { id: true } })
  if (!atual) throw naoEncontrado("Fornecedor")
  return tx.fornecedor.update({ where: { id: fornecedor.id }, data: dados, select: { id: true, nome: true } })
}

async function validarNutricional(tx: Prisma.TransactionClient, dados: NonNullable<DadosFormularioInsumo["nutricao"]>) {
  if (dados.alimentoReferenciaId && !await tx.alimentoReferencia.findUnique({ where: { id: dados.alimentoReferenciaId }, select: { id: true } })) {
    throw naoEncontrado("Alimento de referência")
  }
  if (!dados.nutrientes) return
  const ids = dados.nutrientes.map((item) => item.nutrienteId)
  if (new Set(ids).size !== ids.length) throw conflito("NUTRIENTE_DUPLICADO", "O mesmo nutriente aparece mais de uma vez.")
  const catalogo = await tx.nutriente.findMany({ where: { id: { in: ids } }, select: { id: true, unidade: true } })
  const porId = new Map(catalogo.map((item) => [item.id, item]))
  if (catalogo.length !== ids.length) throw naoEncontrado("Nutriente")
  for (const item of dados.nutrientes) {
    if (porId.get(item.nutrienteId)?.unidade !== item.unidade) throw conflito("UNIDADE_NUTRIENTE_INCOMPATIVEL", "A unidade informada não corresponde ao catálogo nutricional.")
    if (item.estado === "CONHECIDO" && item.valor !== null && !Number.isFinite(Number(item.valor))) throw new ErroDeNegocio(422, "VALOR_NUTRICIONAL_INVALIDO", "Informe um valor nutricional válido.")
  }
}

async function persistirNutricional(tx: Prisma.TransactionClient, tenantId: string, insumoId: string, dados: NonNullable<DadosFormularioInsumo["nutricao"]>) {
  if (dados.alimentoReferenciaId !== undefined) await tx.insumo.update({ where: { id: insumoId }, data: { alimentoReferenciaId: dados.alimentoReferenciaId } })
  if (!dados.nutrientes) return
  for (const item of dados.nutrientes) {
    await tx.insumoNutriente.upsert({
      where: { tenantId_insumoId_nutrienteId: { tenantId, insumoId, nutrienteId: item.nutrienteId } },
      update: { valor: item.valor === null ? null : Number(item.valor), estado: item.estado, unidade: item.unidade, origem: "OVERRIDE", observacao: item.observacao },
      create: { tenantId, insumoId, nutrienteId: item.nutrienteId, valor: item.valor === null ? null : Number(item.valor), estado: item.estado, unidade: item.unidade, origem: "OVERRIDE", observacao: item.observacao },
    })
  }
}

async function salvar(tenantId: string, userId: string, id: string | undefined, dados: DadosFormularioInsumo, opcoes: OpcoesDoFormulario) {
  if (dados.nutricao && !opcoes.permiteNutricao) throw new ErroDeNegocio(403, "MODULO_NUTRICAO_NAO_DISPONIVEL", "O módulo de nutrição não está disponível para este negócio.")
  if (dados.nutricao) await garantirCatalogoNutricional()
  const db = prismaDoTenant(tenantId)
  const resultado = await db.$transaction(async (tx) => {
    const antes = id ? await tx.insumo.findFirst({ where: { id }, select: { id: true, nome: true, unidadeBase: true, embalagemQtde: true, embalagemPrecoCentavos: true, custoPorUnidadeBaseCentavos: true, fatorCorrecao: true, fatorCoccao: true } }) : null
    if (id && !antes) throw naoEncontrado("Insumo")
    await validarCadastro(tx as unknown as Prisma.TransactionClient, dados.cadastro, id)
    const unidadeBase = unidadeBaseDe(dados.cadastro.unidadeEntrada)
    const embalagemQtde = paraUnidadeBase(dados.cadastro.embalagemQuantidade, dados.cadastro.unidadeEntrada)
    const custo = custoPorUnidadeBase(dados.cadastro.embalagemPrecoCentavos, embalagemQtde)
    if (antes && antes.unidadeBase !== unidadeBase && await tx.estoqueInsumo.findFirst({ where: { insumoId: id }, select: { id: true } })) throw conflito("UNIDADE_COM_ESTOQUE", "A unidade base de um insumo com estoque cadastrado não pode ser alterada.")
    const fornecedorPersistido = await persistirFornecedor(tx as unknown as Prisma.TransactionClient, tenantId, dados.fornecedor)
    const fornecedorId = fornecedorPersistido?.id ?? dados.ajustes.fornecedorPadraoId
    if (fornecedorId && !await tx.fornecedor.findFirst({ where: { id: fornecedorId, ativo: true }, select: { id: true } })) throw naoEncontrado("Fornecedor ativo")
    await validarNutricional(tx as unknown as Prisma.TransactionClient, dados.nutricao ?? {})
    const campos = {
      nome: dados.cadastro.nome, tipo: dados.cadastro.tipo, categoriaId: dados.cadastro.categoriaId, unidadeBase,
      fornecedorPadraoId: fornecedorId, embalagemQtde: embalagemQtde.toFixed(3), embalagemPrecoCentavos: dados.cadastro.embalagemPrecoCentavos,
      custoPorUnidadeBaseCentavos: custo.toFixed(6), fatorCorrecao: dados.cadastro.fatorCorrecao.toFixed(3), fatorCoccao: dados.cadastro.fatorCoccao.toFixed(3), ativo: dados.cadastro.ativo,
      xicaraNaBase: medidaOuNula(dados.ajustes.xicaraNaBase), colherNaBase: medidaOuNula(dados.ajustes.colherNaBase),
      ...(antes && antes.unidadeBase !== unidadeBase ? { xicaraNaBase: null, colherNaBase: null } : {}),
    }
    const insumo = id ? await tx.insumo.update({ where: { id }, data: campos, select: { id: true } }) : await tx.insumo.create({ data: { tenantId, ...campos }, select: { id: true } })
    const precoMudou = !antes || antes.unidadeBase !== unidadeBase || antes.embalagemPrecoCentavos !== dados.cadastro.embalagemPrecoCentavos || antes.embalagemQtde.toNumber() !== embalagemQtde
    const nutricaoMudou = Boolean(dados.nutricao) || !antes || antes.unidadeBase !== unidadeBase || antes.fatorCorrecao.toNumber() !== dados.cadastro.fatorCorrecao || antes.fatorCoccao.toNumber() !== dados.cadastro.fatorCoccao
    if (precoMudou && dados.cadastro.embalagemPrecoCentavos > 0) await tx.insumoPrecoHistorico.create({ data: { tenantId, insumoId: insumo.id, unidadeBase, embalagemQtde: embalagemQtde.toFixed(3), embalagemPrecoCentavos: dados.cadastro.embalagemPrecoCentavos, custoPorUnidadeBaseCentavos: custo.toFixed(6), origem: "MANUAL" } })
    if (dados.nutricao) await persistirNutricional(tx as unknown as Prisma.TransactionClient, tenantId, insumo.id, dados.nutricao)
    if (precoMudou) {
      const produtosImpactados = await recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, [insumo.id])
      if (nutricaoMudou) await marcarCalculosNutricionaisDesatualizadosPorInsumos(tx as unknown as Prisma.TransactionClient, tenantId, [insumo.id])
      await tx.auditLog.create({ data: { tenantId, userId, entidade: "Insumo", entidadeId: insumo.id, acao: id ? "ATUALIZAR" : "CRIAR", depois: { fornecedorId, ajustes: dados.ajustes } as unknown as Prisma.InputJsonValue } })
      return { id: insumo.id, produtosImpactados, alerta: antes && antes.unidadeBase === unidadeBase ? variacaoDePreco(antes.custoPorUnidadeBaseCentavos.toString(), custo.toFixed(6)) : null, fornecedor: fornecedorPersistido }
    }
    if (nutricaoMudou) await marcarCalculosNutricionaisDesatualizadosPorInsumos(tx as unknown as Prisma.TransactionClient, tenantId, [insumo.id])
    await tx.auditLog.create({ data: { tenantId, userId, entidade: "Insumo", entidadeId: insumo.id, acao: id ? "ATUALIZAR" : "CRIAR", depois: { fornecedorId, ajustes: dados.ajustes } as unknown as Prisma.InputJsonValue } })
    return { id: insumo.id, produtosImpactados: [], alerta: null, fornecedor: fornecedorPersistido }
  })
  if (id && dados.nutricao) await recalcularDependentesDoInsumo(tenantId, [resultado.id])
  return { ...resultado, alertas: resultado.alerta?.alerta ? [{ nome: dados.cadastro.nome, percentual: resultado.alerta.percentual }] : [] }
}

export function criarFormularioDeInsumo(tenantId: string, userId: string, dados: DadosFormularioInsumo, opcoes: OpcoesDoFormulario = {}) {
  return salvar(tenantId, userId, undefined, dados, opcoes)
}

export function atualizarFormularioDeInsumo(tenantId: string, userId: string, insumoId: string, dados: DadosFormularioInsumo, opcoes: OpcoesDoFormulario = {}) {
  return salvar(tenantId, userId, insumoId, dados, opcoes)
}
