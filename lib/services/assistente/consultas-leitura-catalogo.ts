import type { ContextoConsultaAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso } from "@/lib/domain/datas"
import {
  PAPEIS_DE_CLIENTES,
  PAPEIS_QUE_EDITAM_CATALOGO,
  podeAcessarEstoque,
  podeOperarPacotes,
  podeVerCusto,
} from "@/lib/domain/permissoes"
import { formatarReais } from "@/lib/domain/rotulos"
import { naoEncontrado, semPermissao } from "@/lib/http/erros"
import type { PeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { obterAlergenicosDoProduto } from "@/lib/services/alergenicos"
import { listarPedidosDoCliente } from "@/lib/services/clientes"
import { calcularCmv } from "@/lib/services/cmv"
import { listarComprasRegistradas, obterCompra } from "@/lib/services/compras-registradas"
import { listarLotesDeEstoque } from "@/lib/services/consulta-de-lotes"
import { listarEstoqueDeProdutos } from "@/lib/services/estoque-produtos"
import { listarMovimentacoesDeInsumo } from "@/lib/services/estoque-insumos"
import { obterFechamentoFinanceiro } from "@/lib/services/financeiro"
import { listarFornecedores } from "@/lib/services/fornecedores"
import { obterCalculoNutricional } from "@/lib/services/nutricao"
import { extratoDoPacote, exigirOperacaoDePacote, listarPacotesDoCliente } from "@/lib/services/pacotes"
import { listarReceitas, obterReceita } from "@/lib/services/receitas"

import { exigirModulo, exigirPapel } from "./consultas-leitura-comum"

export async function consultaFechamento(
  ctx: ContextoConsultaAssistente,
  periodo: PeriodoFinanceiro,
) {
  exigirPapel(ctx.papel, ["DONO", "GERENTE"])
  if (!podeVerCusto(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "FINANCEIRO")
  const dados = await obterFechamentoFinanceiro(ctx.tenantId, periodo)
  return {
    dados,
    texto: `Fechamento de ${periodo.de} a ${periodo.ate}: resultado ${formatarReais(dados.resultadoCentavos)}.`,
  }
}

export async function consultaCmv(ctx: ContextoConsultaAssistente, periodo: PeriodoFinanceiro) {
  exigirPapel(ctx.papel, ["DONO", "GERENTE"])
  await exigirModulo(ctx, "FINANCEIRO")
  const dados = await calcularCmv(ctx.tenantId, periodo)
  const real = dados.real ? formatarReais(dados.real.centavos) : "indisponível"
  return {
    dados,
    texto: `CMV de ${periodo.de} a ${periodo.ate}: teórico ${formatarReais(dados.teorico.centavos)}; real ${real}.`,
  }
}

export async function consultaClientePedidos(
  ctx: ContextoConsultaAssistente,
  filtros: { clienteId: string; cursor?: string },
) {
  exigirPapel(ctx.papel, PAPEIS_DE_CLIENTES)
  const dados = await listarPedidosDoCliente(ctx.tenantId, filtros.clienteId, {
    cursor: filtros.cursor,
    limite: LIMITE_PADRAO_LISTA,
  })
  return {
    dados,
    texto: dados.itens.length
      ? `${dados.itens.length} pedido(s) deste cliente.`
      : "Este cliente ainda não tem pedidos.",
  }
}

export async function consultaPacotesCliente(
  ctx: ContextoConsultaAssistente,
  filtros: { clienteId: string; status?: "ATIVO" | "ESGOTADO" | "VENCIDO" | "CANCELADO" | "todos"; cursor?: string },
) {
  exigirOperacaoDePacote(ctx.papel)
  const dados = await listarPacotesDoCliente(ctx.tenantId, filtros.clienteId, ctx.timezone, {
    status: filtros.status ?? "todos",
    cursor: filtros.cursor,
    limite: LIMITE_PADRAO_LISTA,
  })
  return {
    dados,
    texto: dados.itens.length ? `${dados.itens.length} pacote(s) deste cliente.` : "Nenhum pacote neste filtro.",
  }
}

export async function consultaPacoteExtrato(
  ctx: ContextoConsultaAssistente,
  filtros: { pacoteId: string; clienteId?: string },
) {
  if (!podeOperarPacotes(ctx.papel)) throw semPermissao()
  const dados = await extratoDoPacote(ctx.tenantId, filtros.pacoteId, ctx.timezone)
  if (filtros.clienteId && dados.pacote.clienteId !== filtros.clienteId) {
    throw naoEncontrado("Pacote")
  }
  return {
    dados,
    texto: `Extrato do pacote ${dados.pacote.id}: saldo ${dados.pacote.saldoUnidades} un.`,
  }
}

export async function consultaEstoqueProdutos(
  ctx: ContextoConsultaAssistente,
  filtros: { busca?: string; abaixoDoMinimo?: boolean; cursor?: string },
) {
  if (!podeAcessarEstoque(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const dados = await listarEstoqueDeProdutos(ctx.tenantId, {
    busca: filtros.busca,
    situacao: filtros.abaixoDoMinimo ? "abaixo" : "todos",
    cursor: filtros.cursor,
    limite: LIMITE_PADRAO_LISTA,
  })
  return {
    dados,
    texto: dados.itens.length
      ? `${dados.itens.length} produto(s) no estoque.`
      : "Nenhum produto encontrado no estoque.",
  }
}

export async function consultaLotes(
  ctx: ContextoConsultaAssistente,
  filtros: { insumoId?: string; produtoId?: string },
) {
  if (!podeAcessarEstoque(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const hoje = hojeNoFuso(ctx.timezone)
  const item = filtros.produtoId
    ? { id: filtros.produtoId, produto: true }
    : filtros.insumoId
      ? { id: filtros.insumoId, produto: false }
      : undefined
  const itens = await listarLotesDeEstoque(ctx.tenantId, hoje, item)
  return {
    dados: { itens },
    texto: itens.length
      ? `${itens.length} lote(s)${item ? " do item" : " com validade em até 7 dias"}.`
      : item
        ? "Nenhum lote com saldo para este item."
        : "Nenhum lote vence nos próximos 7 dias.",
  }
}

export async function consultaMovimentacoesInsumo(
  ctx: ContextoConsultaAssistente,
  filtros: { insumoId: string; cursor?: string },
) {
  if (!podeAcessarEstoque(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const dados = await listarMovimentacoesDeInsumo(
    ctx.tenantId,
    filtros.insumoId,
    filtros.cursor,
    LIMITE_PADRAO_LISTA,
  )
  return {
    dados,
    texto: dados.itens.length
      ? `${dados.itens.length} movimentação(ões) deste insumo.`
      : "Nenhuma movimentação neste insumo.",
  }
}

export async function consultaReceitas(
  ctx: ContextoConsultaAssistente,
  filtros: { busca?: string; cursor?: string },
) {
  const dados = await listarReceitas(
    ctx.tenantId,
    { busca: filtros.busca, ativo: "true", cursor: filtros.cursor, limite: LIMITE_PADRAO_LISTA },
    podeVerCusto(ctx.papel),
  )
  return {
    dados,
    texto: dados.itens.length ? `${dados.itens.length} receita(s).` : "Nenhuma receita encontrada.",
  }
}

export async function consultaReceita(ctx: ContextoConsultaAssistente, id: string) {
  const dados = await obterReceita(ctx.tenantId, id, podeVerCusto(ctx.papel))
  if (!dados) throw naoEncontrado("Receita")
  return { dados, texto: `Receita ${dados.nome}.` }
}

export async function consultaAlergenicos(ctx: ContextoConsultaAssistente, produtoId: string) {
  await exigirModulo(ctx, "NUTRICAO")
  const dados = await obterAlergenicosDoProduto(ctx.tenantId, produtoId)
  return { dados, texto: "Alergênicos do produto." }
}

export async function consultaNutricao(
  ctx: ContextoConsultaAssistente,
  filtros: { id: string; tipo?: "produto" | "receita" },
) {
  await exigirModulo(ctx, "NUTRICAO")
  const tipo = filtros.tipo ?? "produto"
  const dados = await obterCalculoNutricional(ctx.tenantId, filtros.id, tipo)
  if (!dados) throw naoEncontrado("Cálculo nutricional")
  return { dados, texto: `Cálculo nutricional do ${tipo}.` }
}

export async function consultaCompras(
  ctx: ContextoConsultaAssistente,
  filtros: { cursor?: string },
) {
  if (!podeAcessarEstoque(ctx.papel) || !podeVerCusto(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const dados = await listarComprasRegistradas(ctx.tenantId, filtros.cursor, LIMITE_PADRAO_LISTA)
  return {
    dados,
    texto: dados.itens.length ? `${dados.itens.length} compra(s) registrada(s).` : "Nenhuma compra registrada.",
  }
}

export async function consultaCompra(ctx: ContextoConsultaAssistente, id: string) {
  if (!podeAcessarEstoque(ctx.papel) || !podeVerCusto(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const dados = await obterCompra(ctx.tenantId, id)
  return { dados, texto: `Compra de ${dados.data}.` }
}

export async function consultaFornecedores(
  ctx: ContextoConsultaAssistente,
  filtros: { busca?: string; cursor?: string },
) {
  exigirPapel(ctx.papel, PAPEIS_QUE_EDITAM_CATALOGO)
  const dados = await listarFornecedores(ctx.tenantId, {
    busca: filtros.busca,
    ativo: "true",
    cursor: filtros.cursor,
    limite: LIMITE_PADRAO_LISTA,
  })
  return {
    dados,
    texto: dados.itens.length ? `${dados.itens.length} fornecedor(es).` : "Nenhum fornecedor encontrado.",
  }
}
