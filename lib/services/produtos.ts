/* eslint-disable max-lines -- listagem inclui margem realizada dos últimos 30 dias (#205) */
import { exigirCriacaoNoPlano, travarCriacaoNoPlano } from "@/lib/services/uso-do-plano"
import { ratearCustoIndireto } from "@/lib/domain/insumos-avancados"
import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { margensRealizadasPorProdutoIds } from "@/lib/services/custo-realizado"
import type { Prisma } from "@/lib/generated/prisma/client"
import { custoDoProduto, escopoDeNomeDoProduto } from "@/lib/domain/produto"
import { margemReal, lucroUnitario, precoSugerido, alertaDeMargem } from "@/lib/domain/preco"
import { paraUnidadeBase, unidadeBaseDe, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { custoDoItemDeInsumo, custoDoItemDeSubReceita } from "@/lib/domain/receita"
import { conflito, naoEncontrado, ErroDeNegocio } from "@/lib/http/erros"
import type { DadosProduto, DadosSimulacao, FiltrosProdutos } from "@/lib/schemas/produto"
import { obterConfigFinanceira, validarCategoriaProduto } from "@/lib/services/config-financeira"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { assinaturaDaComposicaoComQuantidades, assinaturaDaComposicaoDoProduto } from "@/lib/domain/alergenicos"
import { marcarAlergenicosDesatualizadosPorProduto } from "@/lib/services/alergenicos"
import { marcarCalculosNutricionaisDesatualizados, recalcularProdutoNutricional } from "@/lib/services/nutricao"
import { somarCustosIndiretosVigentes } from "@/lib/services/custos-indiretos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const n = (value: Prisma.Decimal | number | null | undefined): number => value === null || value === undefined ? 0 : typeof value === "number" ? value : value.toNumber()

async function calcularProduto(tenantId: string, dados: Pick<DadosProduto, "itens" | "tempoPreparoMin" | "margemAlvoPercent"> | DadosSimulacao) {
  const db = prismaDoTenant(tenantId)
  const insumoIds = dados.itens.flatMap((i) => "insumoId" in i && i.insumoId ? [i.insumoId] : [])
  const receitaIds = dados.itens.flatMap((i) => "receitaId" in i && i.receitaId ? [i.receitaId] : [])
  const [insumos, receitas, config, tenant] = await Promise.all([
    db.insumo.findMany({ where: { id: { in: insumoIds }, ativo: true }, select: { id: true, nome: true, tipo: true, unidadeBase: true, custoPorUnidadeBaseCentavos: true } }),
    db.receita.findMany({
      where: { id: { in: receitaIds }, ativo: true },
      select: {
        id: true, nome: true, rendimentoUnidade: true, custoPorRendimentoCentavos: true, custoTotalCentavos: true,
        itens: {
          orderBy: { ordem: "asc" },
          include: {
            insumo: { select: { nome: true, unidadeBase: true, custoPorUnidadeBaseCentavos: true, fatorCorrecao: true } },
            subReceita: { select: { nome: true, custoPorRendimentoCentavos: true } },
          },
        },
      },
    }),
    obterConfigFinanceira(tenantId),
    db.tenant.findFirst({ where: { id: tenantId }, select: { timezone: true } }),
  ])
  const despesasMensais = await somarCustosIndiretosVigentes(db, hojeNoFuso(tenant?.timezone ?? "America/Sao_Paulo"))
  if (insumos.length !== insumoIds.length) throw new ErroDeNegocio(422, "INSUMO_INATIVO", "Um ou mais insumos não existem ou estão inativos.")
  if (receitas.length !== receitaIds.length) throw new ErroDeNegocio(422, "SUBRECEITA_INVALIDA", "Uma ou mais receitas não existem ou estão inativas.")
  const linhas: { chave: string; nome: string; origem: "insumo" | "receita"; custoCentavos: number; detalhes?: { nome: string; custoCentavos: number }[] }[] = []
  const custosInsumo: { tipo: (typeof insumos)[number]["tipo"]; custoCentavos: number }[] = []
  const custosReceita: { custoCentavos: number }[] = []
  for (const item of dados.itens) {
    if ("insumoId" in item && item.insumoId) {
      const insumo = insumos.find((i) => i.id === item.insumoId)!
      const unidade = item.unidade as UnidadeDeEntrada
      if ((unidade === "G" || unidade === "KG") !== (insumo.unidadeBase === "G") || (unidade === "ML" || unidade === "L") !== (insumo.unidadeBase === "ML") || (unidade === "UN") !== (insumo.unidadeBase === "UN")) throw new ErroDeNegocio(422, "UNIDADE_INCOMPATIVEL", "A unidade do item é incompatível com o insumo.")
      const custoCentavos = paraUnidadeBase(item.quantidade, unidade) * n(insumo.custoPorUnidadeBaseCentavos)
      linhas.push({ chave: item.insumoId, nome: insumo.nome, origem: "insumo", custoCentavos })
      custosInsumo.push({ tipo: insumo.tipo, custoCentavos })
      continue
    }
    if ("receitaId" in item && item.receitaId) {
      const receita = receitas.find((i) => i.id === item.receitaId)!
      if (receita.rendimentoUnidade !== unidadeBaseDe(item.unidade as UnidadeDeEntrada)) throw new ErroDeNegocio(422, "UNIDADE_INCOMPATIVEL", "A unidade do item precisa corresponder ao rendimento da receita.")
      const quantidadeBase = paraUnidadeBase(item.quantidade, item.unidade as UnidadeDeEntrada)
      const custoCentavos = quantidadeBase * n(receita.custoPorRendimentoCentavos)
      const custoTotalReceita = n(receita.custoTotalCentavos)
      const detalhes = custoTotalReceita > 0
        ? receita.itens.flatMap((linha) => {
          try {
            let itemCusto = 0
            let nome = "Item"
            if (linha.insumo) {
              nome = linha.insumo.nome
              itemCusto = custoDoItemDeInsumo(
                { quantidade: n(linha.quantidade), unidade: linha.unidade as UnidadeDeEntrada, quantidadeEhBruta: linha.quantidadeEhBruta },
                { custoPorUnidadeBaseCentavos: n(linha.insumo.custoPorUnidadeBaseCentavos), fatorCorrecao: n(linha.insumo.fatorCorrecao) || 1, unidadeBase: linha.insumo.unidadeBase as UnidadeBase },
              ).custoCentavos
            } else if (linha.subReceita) {
              nome = linha.subReceita.nome
              itemCusto = custoDoItemDeSubReceita(paraUnidadeBase(n(linha.quantidade), linha.unidade as UnidadeDeEntrada), n(linha.subReceita.custoPorRendimentoCentavos))
            } else return []
            return [{ nome, custoCentavos: itemCusto * quantidadeBase * n(receita.custoPorRendimentoCentavos) / custoTotalReceita }]
          } catch {
            return []
          }
        })
        : []
      linhas.push({ chave: item.receitaId, nome: receita.nome, origem: "receita", custoCentavos, detalhes })
      custosReceita.push({ custoCentavos })
    }
  }
  const custo = custoDoProduto({ itensDeInsumo: custosInsumo, itensDeReceita: custosReceita, tempoPreparoMin: dados.tempoPreparoMin ?? null, custoHoraMaoDeObraCentavos: config.custoHoraMaoDeObraCentavos, custoIndiretoCentavos: ratearCustoIndireto(despesasMensais, config.volumeMensalEstimado) })
  const taxa = "taxaPagamentoPercent" in dados && dados.taxaPagamentoPercent !== undefined ? dados.taxaPagamentoPercent : Math.max(config.taxaPixPercent, config.taxaCartaoPercent)
  const margemAlvo = dados.margemAlvoPercent ?? config.margemPadraoPercent
  const sugerido = precoSugerido(custo.custoTotal, margemAlvo, taxa, config.impostoPercent, config.arredondamentoPreco)
  const precoPraticado = "precoVendaCentavos" in dados ? dados.precoVendaCentavos ?? sugerido : sugerido
  return { ...custo, linhas, margemAlvoPercent: margemAlvo, taxaPagamentoPercent: taxa, impostoPercent: config.impostoPercent, precoSugeridoCentavos: sugerido, precoVendaCentavos: precoPraticado, margemRealPercent: margemReal(precoPraticado, custo.custoTotal, taxa, config.impostoPercent), lucroUnitarioCentavos: lucroUnitario(precoPraticado, custo.custoTotal, taxa, config.impostoPercent), alerta: alertaDeMargem(margemReal(precoPraticado, custo.custoTotal, taxa, config.impostoPercent), margemAlvo) }
}

export async function simularPreco(tenantId: string, dados: DadosSimulacao) { return calcularProduto(tenantId, dados) }

export async function listarProdutos(tenantId: string, filtros: FiltrosProdutos, verCusto: boolean) {
  const db = prismaDoTenant(tenantId)
  const where = {
    ...(filtros.ativo === "todos" ? {} : { ativo: filtros.ativo === "true" }),
    ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" as const } } : {}),
    ...(filtros.semCliente === "true" ? { clienteId: null } : filtros.clienteId ? { clienteId: filtros.clienteId } : {}),
  }
  const [linhas, config, total, tenant] = await Promise.all([
    db.produto.findMany({
      where,
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      take: filtros.limite + 1,
      ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
      include: {
        categoria: { select: { id: true, nome: true } },
        cliente: { select: { id: true, nome: true } },
      },
    }),
    verCusto ? obterConfigFinanceira(tenantId) : Promise.resolve(null),
    db.produto.count({ where }),
    verCusto ? db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } }) : Promise.resolve(null),
  ])
  const hasMore = linhas.length > filtros.limite
  const pagina = linhas.slice(0, filtros.limite)

  let realizadas = new Map<string, { margemRealizadaPercent: number; usouCustoCadastro: boolean; causas: string[] }>()
  if (verCusto && tenant && pagina.length > 0) {
    const ate = hojeNoFuso(tenant.timezone || "America/Sao_Paulo")
    const de = somarDias(ate, -29)
    realizadas = await margensRealizadasPorProdutoIds(
      tenantId,
      pagina.map((p) => p.id),
      { de, ate },
    )
  }

  const itens = pagina.map((p) => {
    const taxa = config ? Math.max(config.taxaPixPercent, config.taxaCartaoPercent) : 0
    const alvo = p.margemAlvoPercent?.toNumber() ?? config?.margemPadraoPercent ?? 0
    const realizada = realizadas.get(p.id)
    return {
      id: p.id,
      nome: p.nome,
      tipo: p.tipo,
      categoria: p.categoria,
      clienteId: p.clienteId,
      cliente: p.cliente,
      precoVendaCentavos: p.precoVendaCentavos,
      custoTotalCentavos: verCusto ? n(p.custoTotalCentavos) : null,
      precoSugeridoCentavos: verCusto ? p.precoSugeridoCentavos : null,
      margemAlvoPercent: verCusto ? alvo : null,
      /** Margem planejada (ficha × preço). */
      margemRealPercent: verCusto ? margemReal(p.precoVendaCentavos, n(p.custoTotalCentavos), taxa, config?.impostoPercent ?? 0) : null,
      /** Margem realizada na produção (últimos 30 dias); null se sem ordem. */
      margemRealizadaPercent: verCusto ? realizada?.margemRealizadaPercent ?? null : null,
      usouCustoCadastro: verCusto ? realizada?.usouCustoCadastro ?? false : false,
      causasDesvio: verCusto ? realizada?.causas ?? [] : [],
      ativo: p.ativo,
    }
  })
  return { itens, total, proximoCursor: hasMore ? itens.at(-1)?.id ?? null : null }
}

export async function obterProduto(tenantId: string, id: string, verCusto: boolean) {
  const produto = await prismaDoTenant(tenantId).produto.findFirst({
    where: { id },
    include: {
      categoria: { select: { id: true, nome: true } },
      cliente: { select: { id: true, nome: true, telefone: true, ativo: true } },
      itens: {
        orderBy: { ordem: "asc" },
        include: {
          insumo: { select: { id: true, nome: true, tipo: true, unidadeBase: true } },
          receita: { select: { id: true, nome: true, rendimentoUnidade: true } },
        },
      },
    },
  })
  if (!produto) return null
  return { ...produto, margemAlvoPercent: verCusto ? produto.margemAlvoPercent : null, precoSugeridoCentavos: verCusto ? produto.precoSugeridoCentavos : null, custoIngredientesCentavos: verCusto ? n(produto.custoIngredientesCentavos) : null, custoEmbalagemCentavos: verCusto ? n(produto.custoEmbalagemCentavos) : null, custoMaoDeObraCentavos: verCusto ? n(produto.custoMaoDeObraCentavos) : null, custoIndiretoCentavos: verCusto ? n(produto.custoIndiretoCentavos) : null, custoTotalCentavos: verCusto ? n(produto.custoTotalCentavos) : null }
}

async function validarClienteDoProduto(
  db: ReturnType<typeof prismaDoTenant>,
  clienteId: string | null | undefined,
  anteriorClienteId: string | null | undefined,
) {
  if (clienteId === null || clienteId === undefined) return null
  const cliente = await db.cliente.findFirst({
    where: { id: clienteId },
    select: { id: true, ativo: true },
  })
  if (!cliente) throw naoEncontrado("Cliente")
  // Associação nova só com cliente ativo; edição pode manter um que ficou inativo.
  if (!cliente.ativo && cliente.id !== anteriorClienteId) {
    throw new ErroDeNegocio(422, "CLIENTE_INATIVO", "Selecione um cliente ativo para o produto personalizado.")
  }
  return cliente.id
}

export async function criarProduto(tenantId: string, userId: string, dados: DadosProduto) { return gravarProduto(tenantId, userId, null, dados) }
export async function atualizarProduto(tenantId: string, userId: string, id: string, dados: DadosProduto) { return gravarProduto(tenantId, userId, id, dados) }
async function gravarProduto(tenantId: string, userId: string, id: string | null, dados: DadosProduto) {
  const db = prismaDoTenant(tenantId)
  const anterior = id ? await db.produto.findFirst({ where: { id }, select: { id: true, clienteId: true } }) : null
  if (id && !anterior) throw naoEncontrado("Produto")
  const clienteId = await validarClienteDoProduto(db, dados.clienteId, anterior?.clienteId)
  const escopo = escopoDeNomeDoProduto(clienteId)
  if (await db.produto.findFirst({
    where: { nome: dados.nome, clienteId: escopo, ...(id ? { NOT: { id } } : {}) },
    select: { id: true },
  })) {
    throw conflito(
      "NOME_EM_USO",
      escopo
        ? "Já existe um produto com esse nome para este cliente."
        : "Já existe um produto genérico com esse nome.",
    )
  }
  await validarCategoriaProduto(tenantId, dados.categoriaId)
  const c = await calcularProduto(tenantId, dados)
  const novoId = await db.$transaction(async (tx) => {
    await travarCriacaoNoPlano(tx, tenantId)
    const atual = id ? await tx.produto.findFirstOrThrow({ where: { id }, select: { ativo: true } }) : null
    if (!atual || (!atual.ativo && dados.ativo)) {
      await exigirCriacaoNoPlano(tx, tenantId, dados.ativo ? "produtos" : undefined)
    }
    const decimal = (valor: number | null | undefined) => valor === undefined ? undefined : valor === null ? null : valor.toFixed(3)
    const input = { nome: dados.nome, descricao: dados.descricao, tipo: dados.tipo, categoriaId: dados.categoriaId, clienteId: escopo, rotuloUnidadeVenda: dados.rotuloUnidadeVenda, tempoPreparoMin: dados.tempoPreparoMin, validadeDias: dados.validadeDias, margemAlvoPercent: c.margemAlvoPercent.toFixed(2), precoVendaCentavos: dados.precoVendaCentavos ?? c.precoSugeridoCentavos, precoManual: dados.precoVendaCentavos !== undefined, ativo: dados.ativo, exigeValidade: dados.exigeValidade, custoIngredientesCentavos: c.custoIngredientes.toFixed(6), custoEmbalagemCentavos: c.custoEmbalagem.toFixed(6), custoMaoDeObraCentavos: c.custoMaoDeObra.toFixed(6), custoDiretoCentavos: c.custoDireto.toFixed(6), custoIndiretoCentavos: c.custoIndireto.toFixed(6), custoTotalCentavos: c.custoTotal.toFixed(6), precoSugeridoCentavos: c.precoSugeridoCentavos, custoCalculadoEm: new Date(), ...(decimal(dados.pesoLiquidoG) !== undefined ? { pesoLiquidoG: decimal(dados.pesoLiquidoG) } : {}), ...(decimal(dados.porcaoQuantidade) !== undefined ? { porcaoQuantidade: decimal(dados.porcaoQuantidade) } : {}), ...(dados.porcaoUnidade !== undefined ? { porcaoUnidade: dados.porcaoUnidade } : {}), ...(decimal(dados.porcoesPorEmbalagem) !== undefined ? { porcoesPorEmbalagem: decimal(dados.porcoesPorEmbalagem) } : {}), ...(dados.medidaCaseira !== undefined ? { medidaCaseira: dados.medidaCaseira } : {}), ...(dados.exibirNutricional !== undefined ? { exibirNutricional: dados.exibirNutricional } : {}) }
    const anteriorNutricao = id
      ? await tx.produto.findFirstOrThrow({
        where: { id },
        select: {
          pesoLiquidoG: true,
          porcoesPorEmbalagem: true,
          itens: { select: { insumoId: true, receitaId: true, quantidade: true, unidade: true } },
        },
      })
      : null
    const p = id ? await tx.produto.update({ where: { id }, data: input, select: { id: true } }) : await tx.produto.create({ data: { ...input, tenantId }, select: { id: true } })
    if (id) await tx.produtoItem.deleteMany({ where: { produtoId: id } })
    await tx.produtoItem.createMany({ data: dados.itens.map((item) => ({ tenantId, produtoId: p.id, insumoId: "insumoId" in item ? item.insumoId ?? null : null, receitaId: "receitaId" in item ? item.receitaId ?? null : null, quantidade: item.quantidade.toFixed(3), unidade: item.unidade, ordem: item.ordem })) })
    if (id && anteriorNutricao) {
      const itensAntes = anteriorNutricao.itens.map((item) => ({
        insumoId: item.insumoId,
        receitaId: item.receitaId,
        quantidade: item.quantidade.toString(),
        unidade: item.unidade,
      }))
      const itensDepois = dados.itens.map((item) => ({
        insumoId: "insumoId" in item ? item.insumoId ?? null : null,
        receitaId: "receitaId" in item ? item.receitaId ?? null : null,
        quantidade: item.quantidade,
        unidade: item.unidade,
      }))
      // Nutrição depende das proporções; alergênicos só do conjunto de itens (R1 / #159).
      const mudouProporcao = assinaturaDaComposicaoComQuantidades(itensAntes) !== assinaturaDaComposicaoComQuantidades(itensDepois)
      const mudouConjuntoDeItens = assinaturaDaComposicaoDoProduto(itensAntes) !== assinaturaDaComposicaoDoProduto(itensDepois)
      const textoDecimal = (valor: { toString(): string } | number | null | undefined) =>
        valor === null || valor === undefined ? null : Number(valor.toString()).toFixed(3)
      const mudouEntradaNutricional = mudouProporcao
        || textoDecimal(anteriorNutricao.pesoLiquidoG) !== textoDecimal(dados.pesoLiquidoG)
        || textoDecimal(anteriorNutricao.porcoesPorEmbalagem) !== textoDecimal(dados.porcoesPorEmbalagem)
      // Marca só quando a entrada do cálculo muda; o recálculo fora da transação limpa o estado.
      if (mudouEntradaNutricional) {
        await marcarCalculosNutricionaisDesatualizados(tx as unknown as Prisma.TransactionClient, tenantId, [p.id])
      }
      // Quantidade/unidade/ordem não pedem nova revisão de alergênicos (ADR 0076).
      if (mudouConjuntoDeItens) {
        await marcarAlergenicosDesatualizadosPorProduto(tx as unknown as Prisma.TransactionClient, tenantId, p.id)
      }
    }
    return p.id
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Produto", entidadeId: novoId, acao: id ? "ATUALIZAR" : "CRIAR", depois: id ? undefined : { eventoProduto: "produto_criado", canal: "PAINEL" } })
  // Espelha receitas: após gravar, recalcula o cache nutricional quando o módulo está ativo.
  const nutricaoAtiva = await db.tenantModulo.findFirst({ where: { modulo: "NUTRICAO", ativo: true }, select: { id: true } })
  if (nutricaoAtiva) {
    try { await recalcularProdutoNutricional(tenantId, novoId) } catch { /* sem itens/rendimento: permanece ausente ou desatualizado */ }
  }
  return novoId
}

export async function desativarProduto(tenantId: string, id: string) { const db = prismaDoTenant(tenantId); if (!await db.produto.findFirst({ where: { id }, select: { id: true } })) throw naoEncontrado("Produto"); await db.produto.update({ where: { id }, data: { ativo: false } }) }
export async function duplicarProduto(tenantId: string, userId: string, id: string) {
  const p = await prismaDoTenant(tenantId).produto.findFirst({ where: { id }, include: { itens: true } })
  if (!p) throw naoEncontrado("Produto")
  return criarProduto(tenantId, userId, {
    nome: `${p.nome} (cópia)`,
    descricao: p.descricao ?? undefined,
    tipo: p.tipo,
    categoriaId: p.categoriaId,
    clienteId: p.clienteId,
    rotuloUnidadeVenda: p.rotuloUnidadeVenda,
    tempoPreparoMin: p.tempoPreparoMin,
    validadeDias: p.validadeDias,
    exigeValidade: p.exigeValidade,
    margemAlvoPercent: n(p.margemAlvoPercent) || undefined,
    precoVendaCentavos: p.precoManual ? p.precoVendaCentavos : undefined,
    ativo: true,
    pesoLiquidoG: p.pesoLiquidoG?.toNumber() ?? null,
    porcaoQuantidade: p.porcaoQuantidade?.toNumber() ?? null,
    porcaoUnidade: p.porcaoUnidade === "G" || p.porcaoUnidade === "ML" || p.porcaoUnidade === "UN" ? p.porcaoUnidade : null,
    porcoesPorEmbalagem: p.porcoesPorEmbalagem?.toNumber() ?? null,
    medidaCaseira: p.medidaCaseira,
    exibirNutricional: p.exibirNutricional,
    itens: p.itens.map((i) => ({ insumoId: i.insumoId, receitaId: i.receitaId, quantidade: i.quantidade.toNumber(), unidade: i.unidade, ordem: i.ordem })),
  })
}
export async function recalcularProduto(tenantId: string, userId: string, id: string, aplicar: boolean) {
  const db = prismaDoTenant(tenantId)
  const p = await db.produto.findFirst({ where: { id }, include: { itens: true } })
  if (!p) throw naoEncontrado("Produto")
  const config = await obterConfigFinanceira(tenantId)
  const dados: DadosProduto = { nome: p.nome, tipo: p.tipo, categoriaId: p.categoriaId, rotuloUnidadeVenda: p.rotuloUnidadeVenda, tempoPreparoMin: p.tempoPreparoMin, validadeDias: p.validadeDias, exigeValidade: p.exigeValidade, margemAlvoPercent: n(p.margemAlvoPercent) || config.margemPadraoPercent, precoVendaCentavos: p.precoVendaCentavos, ativo: p.ativo, itens: p.itens.map((i) => ({ insumoId: i.insumoId, receitaId: i.receitaId, quantidade: i.quantidade.toNumber(), unidade: i.unidade, ordem: i.ordem })) }
  const c = await calcularProduto(tenantId, { ...dados, precoVendaCentavos: aplicar ? undefined : p.precoVendaCentavos })
  await db.produto.update({ where: { id }, data: { custoIngredientesCentavos: c.custoIngredientes.toFixed(6), custoEmbalagemCentavos: c.custoEmbalagem.toFixed(6), custoMaoDeObraCentavos: c.custoMaoDeObra.toFixed(6), custoDiretoCentavos: c.custoDireto.toFixed(6), custoIndiretoCentavos: c.custoIndireto.toFixed(6), custoTotalCentavos: c.custoTotal.toFixed(6), precoSugeridoCentavos: c.precoSugeridoCentavos, ...(aplicar ? { precoVendaCentavos: c.precoSugeridoCentavos, precoManual: false } : {}), custoCalculadoEm: new Date() } })
  if (aplicar) await registrarAuditoria({ tenantId, userId, entidade: "Produto", entidadeId: id, acao: "ALTERAR_PRECO", antes: { precoVendaCentavos: p.precoVendaCentavos }, depois: { precoVendaCentavos: c.precoSugeridoCentavos } })
  return c
}
