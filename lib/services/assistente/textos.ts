import { formatarReais } from "@/lib/domain/rotulos"
import type { PainelDeHoje } from "@/lib/services/hoje"

function dataBr(iso: string): string {
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

export function textoDoPainelDeHoje(painel: PainelDeHoje, nome: string): string {
  const partes = [`Olá, ${nome}. Resumo de ${dataBr(painel.data)}:`]
  partes.push(`${painel.totalDePedidos} pedido${painel.totalDePedidos === 1 ? "" : "s"}`)
  if (painel.financeiro) {
    const totalDia = painel.financeiro.recebidoCentavos + painel.financeiro.aReceberCentavos
    partes.push(`total do dia ${formatarReais(totalDia)}`)
  }
  if (painel.entregas.length) {
    partes.push(`${painel.entregas.length} entrega${painel.entregas.length === 1 ? "" : "s"}`)
  }
  if (painel.producao?.unidades) {
    partes.push(`${painel.producao.unidades} unidade${painel.producao.unidades === 1 ? "" : "s"} a produzir`)
  }
  if (painel.alertasInflacao?.length) {
    const primeiro = painel.alertasInflacao[0]?.dados.insumos[0]
    if (primeiro) partes.push(`⚠️ ${primeiro.nome} subiu ${primeiro.percentual.toFixed(0)}%`)
  }
  if (painel.exigemAcao.length) {
    partes.push(`${painel.exigemAcao.length} item${painel.exigemAcao.length === 1 ? "" : "s"} pedem atenção`)
  }
  return partes.join(". ") + "."
}

export function textoDePedidos(total: number, data?: string): string {
  if (!total) return data ? `Nenhum pedido em ${dataBr(data)}.` : "Nenhum pedido encontrado."
  return data
    ? `${total} pedido${total === 1 ? "" : "s"} em ${dataBr(data)}.`
    : `${total} pedido${total === 1 ? "" : "s"} encontrados.`
}

export function textoDeEntregas(total: number, data: string): string {
  if (!total) return `Nenhuma entrega em ${dataBr(data)}.`
  return `${total} entrega${total === 1 ? "" : "s"} em ${dataBr(data)}.`
}

export function textoDeProducao(produtos: number, inicio: string, fim: string): string {
  const periodo = inicio === fim ? dataBr(inicio) : `${dataBr(inicio)} a ${dataBr(fim)}`
  if (!produtos) return `Nada a produzir em ${periodo}.`
  return `${produtos} produto${produtos === 1 ? "" : "s"} na produção de ${periodo}.`
}

export function textoDeEstoque(total: number, abaixo: boolean): string {
  if (!total) return abaixo ? "Nenhum insumo abaixo do mínimo." : "Nenhum insumo encontrado."
  return abaixo
    ? `${total} insumo${total === 1 ? "" : "s"} abaixo do mínimo.`
    : `${total} insumo${total === 1 ? "" : "s"} no estoque.`
}

export function textoDeAlertas(inflacao: number, estoque: number, margem: number): string {
  const partes: string[] = []
  if (inflacao) partes.push(`${inflacao} alerta${inflacao === 1 ? "" : "s"} de inflação`)
  if (estoque) partes.push(`${estoque} insumo${estoque === 1 ? "" : "s"} abaixo do mínimo`)
  if (margem) partes.push(`${margem} produto${margem === 1 ? "" : "s"} com margem baixa`)
  if (!partes.length) return "Sem alertas no momento."
  return partes.join("; ") + "."
}

export function textoDeMargens(produtos: number, inicio: string, fim: string): string {
  const periodo = inicio === fim ? dataBr(inicio) : `${dataBr(inicio)} a ${dataBr(fim)}`
  if (!produtos) return `Sem margens em ${periodo}.`
  return `Margens de ${produtos} produto${produtos === 1 ? "" : "s"} em ${periodo}.`
}

export function textoDoResumoDiario(entrada: {
  nomeUsuario: string
  nomeNegocio: string
  data: string
  pedidos: number
  faturamentoCentavos?: number
  entregas: number
  alertas: number
}): string {
  const partes = [`Bom dia, ${entrada.nomeUsuario}. ${entrada.nomeNegocio} em ${dataBr(entrada.data)}:`]
  partes.push(`${entrada.pedidos} pedido${entrada.pedidos === 1 ? "" : "s"}`)
  if (entrada.faturamentoCentavos !== undefined) {
    partes.push(formatarReais(entrada.faturamentoCentavos))
  }
  partes.push(`${entrada.entregas} entrega${entrada.entregas === 1 ? "" : "s"}`)
  if (entrada.alertas) partes.push(`⚠️ ${entrada.alertas} alerta${entrada.alertas === 1 ? "" : "s"}`)
  return partes.join(" · ") + "."
}
