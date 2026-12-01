/** Eventos oficiais da seção 17 (`docs/produto-saas.md`, #37). */
export const EVENTOS_DE_PRODUTO = [
  "cadastro",
  "onboarding_passo",
  "produto_criado",
  "cardapio_publicado",
  "pedido_criado",
  "pedido_pago",
  "lista_compras_gerada",
] as const

export type NomeEventoProduto = (typeof EVENTOS_DE_PRODUTO)[number]

export type CanalEventoProduto = "web" | "vitrine" | "backoffice" | "sistema"

export interface TenantParaMetrica {
  id: string
  criadoEm: Date
}

export interface EventoParaMetrica {
  tenantId: string
  evento: NomeEventoProduto
  ocorridoEm: Date
}

export interface ProdutoParaMetrica {
  tenantId: string
  temCustoCalculado: boolean
}

export interface ResumoMetricasProduto {
  totalTenants: number
  ativacao: {
    ativados: number
    total: number
    percentual: number
    metaPercentual: number
  }
  tempoAtePrimeiroCardapio: {
    medianaMinutos: number | null
    amostra: number
    metaMinutos: number
  }
  retencaoW4: {
    retidos: number
    elegiveis: number
    percentual: number | null
    metaPercentual: number
  }
  produtosComCusto: {
    comCusto: number
    totalAtivos: number
    percentual: number
    metaPercentual: number
  }
  totaisPorEvento: Record<NomeEventoProduto, number>
}

const MS_DIA = 24 * 60 * 60 * 1000
const MS_MINUTO = 60 * 1000

function arredondar1Casa(valor: number): number {
  return Math.round(valor * 10) / 10
}

function calcularMediana(valores: number[]): number | null {
  if (valores.length === 0) return null
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  if (ordenados.length % 2 === 1) return arredondar1Casa(ordenados[meio])
  return arredondar1Casa((ordenados[meio - 1] + ordenados[meio]) / 2)
}

/**
 * Calcula as métricas de sucesso da seção 17 de forma pura (sem banco, sem PII).
 */
export function calcularMetricasDeProduto(entrada: {
  tenants: readonly TenantParaMetrica[]
  eventos: readonly EventoParaMetrica[]
  produtosAtivos: readonly ProdutoParaMetrica[]
  agora?: Date
}): ResumoMetricasProduto {
  const agora = entrada.agora ?? new Date()
  const totaisPorEvento: Record<NomeEventoProduto, number> = {
    cadastro: 0,
    onboarding_passo: 0,
    produto_criado: 0,
    cardapio_publicado: 0,
    pedido_criado: 0,
    pedido_pago: 0,
    lista_compras_gerada: 0,
  }

  const primeiroPedidoPorTenant = new Map<string, Date>()
  const primeiroCardapioPorTenant = new Map<string, Date>()
  const pedidosPorTenant = new Map<string, Date[]>()

  for (const ev of entrada.eventos) {
    totaisPorEvento[ev.evento] = (totaisPorEvento[ev.evento] ?? 0) + 1
    if (ev.evento === "pedido_criado") {
      const atual = primeiroPedidoPorTenant.get(ev.tenantId)
      if (!atual || ev.ocorridoEm < atual) primeiroPedidoPorTenant.set(ev.tenantId, ev.ocorridoEm)
      const lista = pedidosPorTenant.get(ev.tenantId) ?? []
      lista.push(ev.ocorridoEm)
      pedidosPorTenant.set(ev.tenantId, lista)
    }
    if (ev.evento === "cardapio_publicado") {
      const atual = primeiroCardapioPorTenant.get(ev.tenantId)
      if (!atual || ev.ocorridoEm < atual) primeiroCardapioPorTenant.set(ev.tenantId, ev.ocorridoEm)
    }
  }

  let ativados = 0
  const minutosAteCardapio: number[] = []
  let elegiveisW4 = 0
  let retidosW4 = 0

  for (const tenant of entrada.tenants) {
    const inicioMs = tenant.criadoEm.getTime()

    const primeiroPedido = primeiroPedidoPorTenant.get(tenant.id)
    if (primeiroPedido && primeiroPedido.getTime() - inicioMs <= 7 * MS_DIA && primeiroPedido.getTime() >= inicioMs) {
      ativados += 1
    }

    const primeiroCardapio = primeiroCardapioPorTenant.get(tenant.id)
    if (primeiroCardapio && primeiroCardapio.getTime() >= inicioMs) {
      minutosAteCardapio.push((primeiroCardapio.getTime() - inicioMs) / MS_MINUTO)
    }

    if (agora.getTime() - inicioMs >= 28 * MS_DIA) {
      elegiveisW4 += 1
      const pedidos = pedidosPorTenant.get(tenant.id) ?? []
      const teveNaSemana4 = pedidos.some((data) => {
        const delta = data.getTime() - inicioMs
        return delta >= 21 * MS_DIA && delta <= 28 * MS_DIA
      })
      if (teveNaSemana4) retidosW4 += 1
    }
  }

  const totalTenants = entrada.tenants.length
  const totalProdutos = entrada.produtosAtivos.length
  const produtosComCusto = entrada.produtosAtivos.filter((p) => p.temCustoCalculado).length

  return {
    totalTenants,
    ativacao: {
      ativados,
      total: totalTenants,
      percentual: totalTenants > 0 ? arredondar1Casa((ativados / totalTenants) * 100) : 0,
      metaPercentual: 60,
    },
    tempoAtePrimeiroCardapio: {
      medianaMinutos: calcularMediana(minutosAteCardapio),
      amostra: minutosAteCardapio.length,
      metaMinutos: 30,
    },
    retencaoW4: {
      retidos: retidosW4,
      elegiveis: elegiveisW4,
      percentual: elegiveisW4 > 0 ? arredondar1Casa((retidosW4 / elegiveisW4) * 100) : null,
      metaPercentual: 40,
    },
    produtosComCusto: {
      comCusto: produtosComCusto,
      totalAtivos: totalProdutos,
      percentual: totalProdutos > 0 ? arredondar1Casa((produtosComCusto / totalProdutos) * 100) : 0,
      metaPercentual: 80,
    },
    totaisPorEvento,
  }
}
