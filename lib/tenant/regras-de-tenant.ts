/**
 * Models com coluna `tenantId` obrigatória (seção 9.3). O teste `prisma-tenant.test.ts` compara esta
 * lista com o `schema.prisma`: um model novo com `tenantId` e fora daqui reprova o CI.
 */
export const MODELOS_COM_TENANT: ReadonlySet<string> = new Set([
  "AssinaturaCliente",
  "AssinaturaClienteItem",
  "AlertaInflacaoInsumo",
  "ApelidoInsumo",
  "AssinaturaSaas",
  "AuditLog",
  "AcaoAssistente",
  "MensagemAssistente",
  "ChamadaModeloAssistente",
  "ConsumoCreditoAssistente",
  "CreditoExtraAssistente",
  "Cardapio",
  "CardapioItem",
  "CalculoNutricional",
  "CalculoNutricionalNutriente",
  "Categoria",
  "Cliente",
  "ClienteEndereco",
  "ClientePerfilNutricional",
  "CodigoVinculo",
  "Compra",
  "CompraItem",
  "ConexaoCanalVenda",
  "ConsumoPacote",
  "LoteEstoque",
  "ConfigFinanceira",
  "ConfiguracaoPesquisaMercado",
  "ContadorSequencial",
  "Convite",
  "CustoIndireto",
  "CustoIndiretoValor",
  "Entrega",
  "EstoqueInsumo",
  "EventoProduto",
  "EstoqueProduto",
  "Fornecedor",
  "Insumo",
  "InsumoNutriente",
  "InsumoAlergenico",
  "ProdutoAlergenico",
  "InsumoPrecoHistorico",
  "LigacaoInsumoMercado",
  "LancamentoFinanceiro",
  "ListaCompras",
  "ListaComprasItem",
  "MapeamentoItemExterno",
  "Membership",
  "ModeloMensagem",
  "ModeloPacote",
  "ModeloPacoteCategoria",
  "ModeloPacoteProduto",
  "MovimentacaoEstoque",
  "NotificacaoLog",
  "OrdemProducao",
  "OrdemProducaoItem",
  "MarcacaoProducao",
  "PacoteCliente",
  "Pagamento",
  "PagamentoPacote",
  "Pedido",
  "PedidoEvento",
  "PedidoExterno",
  "PedidoItem",
  "PedidoTaxaCanal",
  "Produto",
  "ProdutoItem",
  "RascunhoCompra",
  "Receita",
  "ReceitaItem",
  "ReceitaVersao",
  "RendimentoRegistrado",
  "TenantModulo",
  "TokenAssistente",
  "VinculoCanal",
  "ZonaEntrega",
  "BloqueioAgenda",
])

/** Dados de referência globais (sem dono): leitura liberada, escrita proibida pelo client do tenant. */
const MODELOS_GLOBAIS_SOMENTE_LEITURA: ReadonlySet<string> = new Set([
  "PlanoSaas",
  "FonteNutricional",
  "Nutriente",
  "AlimentoReferencia",
  "AlimentoReferenciaNutriente",
  "MercadoFonte",
  "ProdutoMercado",
  "ColetaMercado",
  "OfertaMercado",
])

const OPERACOES_DE_LEITURA_E_ALTERACAO = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "delete",
  "deleteMany",
])
const OPERACOES_DE_LEITURA = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
])

type Args = Record<string, unknown>

/**
 * O `tenantId` só vem da sessão (seção 8.3). Se o código chamador informar outro valor, é bug (ou
 * ataque): falhamos alto em vez de sobrescrever em silêncio.
 */
function exigirSemDivergencia(informado: unknown, tenantId: string, campo: string, onde: string): void {
  if (typeof informado === "string" && informado !== tenantId) {
    throw new Error(`${campo} divergente do tenant da sessão em ${onde}.`)
  }
}

function comTenantNoWhere(args: Args, filtro: { tenantId: string } | { id: string }): Args {
  const where = (args.where as Args | undefined) ?? {}
  const [campo, valor] = Object.entries(filtro)[0] as [string, string]
  exigirSemDivergencia(where[campo], valor, campo === "id" ? "where.id" : "where.tenantId", "query")
  return { ...args, where: { ...where, ...filtro } }
}

function comTenantNaLinha(linha: unknown, tenantId: string): unknown {
  const dados = (linha ?? {}) as Args
  exigirSemDivergencia(dados.tenantId, tenantId, "data.tenantId", "escrita")
  return { ...dados, tenantId }
}

/**
 * Aplica o isolamento de tenant a UMA operação. Função pura (testável sem banco).
 * Lança erro quando a operação não pode ser isolada com segurança.
 */
export function aplicarTenant(model: string, operation: string, args: Args | undefined, tenantId: string): Args {
  const a: Args = args ?? {}

  if (MODELOS_COM_TENANT.has(model)) {
    if (OPERACOES_DE_LEITURA_E_ALTERACAO.has(operation)) return comTenantNoWhere(a, { tenantId })
    if (operation === "upsert") {
      return {
        ...comTenantNoWhere(a, { tenantId }),
        create: comTenantNaLinha(a.create, tenantId),
      }
    }
    if (operation === "create") return { ...a, data: comTenantNaLinha(a.data, tenantId) }
    if (operation === "createMany" || operation === "createManyAndReturn") {
      const linhas = Array.isArray(a.data) ? a.data : [a.data]
      return { ...a, data: linhas.map((l) => comTenantNaLinha(l, tenantId)) }
    }
    throw new Error(`Operação ${operation} em ${model} sem regra de tenant.`)
  }

  // O próprio Tenant só enxerga e altera a si mesmo (por `id`), e não é criado nem removido por aqui.
  if (model === "Tenant") {
    if (operation === "update" || OPERACOES_DE_LEITURA.has(operation) || operation === "updateMany") {
      return comTenantNoWhere(a, { id: tenantId })
    }
    throw new Error(`Operação ${operation} em Tenant não é permitida no client do tenant.`)
  }

  if (MODELOS_GLOBAIS_SOMENTE_LEITURA.has(model) && OPERACOES_DE_LEITURA.has(operation)) return a

  throw new Error(
    `${model} não é acessível pelo client do tenant. Use um service em lib/services/plataforma (seção 8.1).`,
  )
}
