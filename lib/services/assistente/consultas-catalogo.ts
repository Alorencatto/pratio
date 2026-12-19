import type { ContextoConsultaAssistente } from "@/lib/auth/assistente"
import { canalParaOrigem } from "@/lib/auth/assistente"
import { podeAcessarClientes } from "@/lib/domain/permissoes"
import { formatarReais } from "@/lib/domain/rotulos"
import { semPermissao } from "@/lib/http/erros"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { listarClientes } from "@/lib/services/clientes"
import { listarProdutos } from "@/lib/services/produtos"

async function auditar(
  ctx: ContextoConsultaAssistente,
  ferramenta: string,
  detalhes: Record<string, unknown> = {},
) {
  if (ctx.canal === "MCP") return
  const entidadeId = ctx.vinculoId ?? ctx.tokenId
  if (!entidadeId) return
  await registrarAuditoria({
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    entidade: "Assistente",
    entidadeId,
    acao: "CONSULTAR",
    depois: { ferramenta, origem: canalParaOrigem(ctx.canal), ...detalhes },
  })
}

/** Busca clientes ativos por nome/telefone (IDs para criar pedido via MCP). */
export async function consultaClientes(
  ctx: ContextoConsultaAssistente,
  filtros: { busca?: string; cursor?: string } = {},
) {
  if (!podeAcessarClientes(ctx.papel)) throw semPermissao()
  const lista = await listarClientes(ctx.tenantId, {
    busca: filtros.busca,
    ativo: "true",
    cursor: filtros.cursor,
    limite: LIMITE_PADRAO_LISTA,
  })
  const itens = lista.itens.map((c) => ({
    id: c.id,
    nome: c.nome,
    telefone: c.telefone,
  }))
  await auditar(ctx, "clientes", { busca: filtros.busca, cursor: filtros.cursor })
  const texto = itens.length
    ? `Encontrei ${itens.length} cliente(s)${filtros.busca ? ` para “${filtros.busca}”` : ""}.`
    : filtros.busca
      ? `Nenhum cliente ativo encontrado para “${filtros.busca}”.`
      : "Nenhum cliente ativo encontrado."
  return { dados: { itens, proximoCursor: lista.proximoCursor }, texto }
}

/** Busca produtos ativos por nome (IDs para criar pedido via MCP). */
export async function consultaProdutos(
  ctx: ContextoConsultaAssistente,
  filtros: { busca?: string; cursor?: string } = {},
) {
  const verPreco = ctx.papel === "DONO" || ctx.papel === "GERENTE" || ctx.papel === "ATENDENTE"
  const lista = await listarProdutos(
    ctx.tenantId,
    { busca: filtros.busca, ativo: "true", cursor: filtros.cursor, limite: LIMITE_PADRAO_LISTA },
    false,
  )
  const itens = lista.itens.map((p) => ({
    id: p.id,
    nome: p.nome,
    precoVendaCentavos: verPreco ? p.precoVendaCentavos : null,
  }))
  await auditar(ctx, "produtos", { busca: filtros.busca, cursor: filtros.cursor })
  const linhas = itens.slice(0, 10).map((p) => {
    const preco = p.precoVendaCentavos !== null ? ` · ${formatarReais(p.precoVendaCentavos)}` : ""
    return `${p.nome} (${p.id})${preco}`
  })
  const texto = itens.length
    ? [
      `Encontrei ${itens.length} produto(s)${filtros.busca ? ` para “${filtros.busca}”` : ""}.`,
      ...linhas,
    ].join("\n")
    : filtros.busca
      ? `Nenhum produto ativo encontrado para “${filtros.busca}”.`
      : "Nenhum produto ativo encontrado."
  return { dados: { itens, proximoCursor: lista.proximoCursor }, texto }
}
