/**
 * Agrega o custo realizado das ordens e dos produtos (#205).
 */

import { paraDecimal } from "@/lib/domain/decimal"
import {
  arredondarCentavos,
  causasDaOrdem,
  margemSobreCusto,
  ordemDaPerda,
  ratearCentavos,
  valorDaLinha,
  type CausaDesvio,
  type CustoRealizadoDaOrdem,
  type CustoRealizadoDoProduto,
  type LinhaConsumoRealizado,
  type OrdemParaCusto,
  type ResultadoCustoRealizado,
} from "@/lib/domain/custo-realizado"
import { zero } from "@/lib/domain/decimal"

/**
 * Custo realizado das ordens e dos produtos.
 * Perda sem ordem entra na ordem do mesmo dia civil. O restante fica em `naoAtribuido`.
 */
export function calcularCustosRealizados(entrada: {
  linhas: readonly LinhaConsumoRealizado[]
  ordens: readonly OrdemParaCusto[]
  taxaPercent: number
  impostoPercent: number
}): ResultadoCustoRealizado {
  const ordensPorId = new Map(entrada.ordens.map((o) => [o.id, o]))
  const ordensPorData = new Map(entrada.ordens.map((o) => [o.data, o.id]))
  const linhasPorOrdem = new Map<string, LinhaConsumoRealizado[]>()
  let naoAtribuido = zero()
  let total = zero()

  for (const linha of entrada.linhas) {
    const valor = valorDaLinha(linha)
    if (valor.isZero()) continue
    total = total.plus(valor)
    const ordemId = linha.tipo === "PERDA"
      ? ordemDaPerda(linha, ordensPorData)
      : linha.ordemProducaoId && ordensPorId.has(linha.ordemProducaoId)
        ? linha.ordemProducaoId
        : null
    if (!ordemId) {
      naoAtribuido = naoAtribuido.plus(valor)
      continue
    }
    const lista = linhasPorOrdem.get(ordemId) ?? []
    lista.push(linha)
    linhasPorOrdem.set(ordemId, lista)
  }

  const totalRealizadoCentavos = arredondarCentavos(total)
  let naoAtribuidoCentavos = arredondarCentavos(naoAtribuido)
  const custosOrdens: CustoRealizadoDaOrdem[] = []
  const acumuladoProduto = new Map<string, {
    nome: string
    quantidade: number
    receitaCentavos: number
    custoPlanejadoTotal: number
    custoRealizadoInsumos: number
    extraUnitario: number
    usouCustoCadastrado: boolean
    causas: Set<CausaDesvio>
    precoVendaCentavos: number
  }>()

  for (const ordem of entrada.ordens) {
    const linhas = linhasPorOrdem.get(ordem.id) ?? []
    let bruto = zero()
    let perdas = zero()
    let usouCustoCadastrado = false
    for (const linha of linhas) {
      const valor = valorDaLinha(linha)
      bruto = bruto.plus(valor)
      if (linha.tipo === "PERDA") perdas = perdas.plus(valor)
      if (linha.usouCustoCadastrado) usouCustoCadastrado = true
    }
    const custoRealizadoCentavos = arredondarCentavos(bruto)
    const perdasCentavos = arredondarCentavos(perdas)
    const custoPlanejadoCentavos = ordem.itens.reduce(
      (s, item) => s + item.qtdeProduzida * item.custoPlanejadoUnitarioCentavos,
      0,
    )
    const causas = causasDaOrdem(ordem, linhas, perdasCentavos)
    custosOrdens.push({
      ordemProducaoId: ordem.id,
      data: ordem.data,
      custoPlanejadoCentavos,
      custoRealizadoCentavos,
      perdasCentavos,
      usouCustoCadastrado,
      causas,
    })

    const pesos = ordem.itens.map((item) => {
      const consumo = item.consumoUnitario.reduce(
        (s, c) => s + paraDecimal(c.quantidade, "Consumo").mul(item.qtdeProduzida).toNumber(),
        0,
      )
      return consumo > 0 ? consumo : item.qtdeProduzida
    })
    const fatias = ratearCentavos(custoRealizadoCentavos, pesos)
    ordem.itens.forEach((item, i) => {
      const atual = acumuladoProduto.get(item.produtoId) ?? {
        nome: item.nome,
        quantidade: 0,
        receitaCentavos: 0,
        custoPlanejadoTotal: 0,
        custoRealizadoInsumos: 0,
        extraUnitario: item.custoMaoDeObraCentavos + item.custoIndiretoCentavos,
        usouCustoCadastrado: false,
        causas: new Set<CausaDesvio>(),
        precoVendaCentavos: item.precoVendaCentavos,
      }
      atual.quantidade += item.qtdeProduzida
      atual.receitaCentavos += item.qtdeProduzida * item.precoVendaCentavos
      atual.custoPlanejadoTotal += item.qtdeProduzida * item.custoPlanejadoUnitarioCentavos
      atual.custoRealizadoInsumos += fatias[i] ?? 0
      atual.usouCustoCadastrado = atual.usouCustoCadastrado || usouCustoCadastrado
      for (const causa of causas) atual.causas.add(causa)
      acumuladoProduto.set(item.produtoId, atual)
    })
  }

  let somaOrdensCentavos = custosOrdens.reduce((s, o) => s + o.custoRealizadoCentavos, 0)
  const ajuste = totalRealizadoCentavos - (somaOrdensCentavos + naoAtribuidoCentavos)
  if (ajuste !== 0 && custosOrdens.length > 0) {
    custosOrdens[custosOrdens.length - 1]!.custoRealizadoCentavos += ajuste
    somaOrdensCentavos += ajuste
  } else if (ajuste !== 0) {
    naoAtribuidoCentavos += ajuste
  }

  const produtos: CustoRealizadoDoProduto[] = [...acumuladoProduto.entries()]
    .map(([produtoId, p]) => {
      const custoRealizadoUnitario = p.quantidade > 0
        ? Math.round(p.custoRealizadoInsumos / p.quantidade) + p.extraUnitario
        : null
      const custoPlanejadoUnitario = p.quantidade > 0
        ? Math.round(p.custoPlanejadoTotal / p.quantidade)
        : 0
      return {
        produtoId,
        nome: p.nome,
        quantidade: p.quantidade,
        receitaCentavos: p.receitaCentavos,
        custoPlanejadoUnitarioCentavos: custoPlanejadoUnitario,
        custoRealizadoUnitarioCentavos: custoRealizadoUnitario,
        margemPlanejadaPercent: margemSobreCusto(
          p.precoVendaCentavos, custoPlanejadoUnitario, entrada.taxaPercent, entrada.impostoPercent,
        ),
        margemRealizadaPercent: custoRealizadoUnitario === null
          ? null
          : margemSobreCusto(
            p.precoVendaCentavos, custoRealizadoUnitario, entrada.taxaPercent, entrada.impostoPercent,
          ),
        usouCustoCadastrado: p.usouCustoCadastrado,
        causas: [...p.causas],
      }
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))

  return {
    ordens: custosOrdens,
    produtos,
    somaOrdensCentavos,
    naoAtribuidoCentavos,
    totalRealizadoCentavos,
  }
}

export function fechaComTotal(
  somaOrdensCentavos: number,
  naoAtribuidoCentavos: number,
  totalRealizadoCentavos: number,
  tolerancia = 1,
): boolean {
  return Math.abs(somaOrdensCentavos + naoAtribuidoCentavos - totalRealizadoCentavos) <= tolerancia
}
