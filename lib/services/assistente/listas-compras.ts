import type { ContextoConsultaAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { dataBrasileira, dinheiro, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import { ErroDeNegocio } from "@/lib/http/erros"
import type { esquemaQueryListaCompras } from "@/lib/schemas/assistente"
import { abrirListaExistente, gerarOuAbrirLista, type ListaDeCompras } from "@/lib/services/listas-compras"
import type { z } from "zod"

export function apresentarLista(lista: ListaDeCompras, criada: boolean) {
  const fornecedores = Map.groupBy(lista.itens.filter((item) => item.embalagens > 0), (item) => item.fornecedorPadrao)
  const grupos = [...fornecedores].sort(([a], [b]) => a === b ? 0 : a === null ? 1 : b === null ? -1 : a.localeCompare(b, "pt-BR"))
    .map(([fornecedor, itens]) => ({
      fornecedor,
      itens: itens.map((item) => ({
        insumo: item.nome,
        comprar: `${item.embalagens} × ${formatarQuantidade(item.embalagem.quantidade, item.unidade)}`,
        quantidade: formatarQuantidade(item.embalagens * item.embalagem.quantidade, item.unidade),
        motivo: item.quantidadeNecessaria === 0 ? "REPOSICAO_MINIMO" : "PEDIDOS",
        comprado: item.comprado,
        ...("custoEstimadoCentavos" in item ? { custoEstimadoCentavos: item.custoEstimadoCentavos } : {}),
      })),
    }))
  const avisos = lista.itens.filter((item) => item.embalagens > 0 && "precoCentavos" in item.embalagem && item.embalagem.precoCentavos === 0).map((item) => ({
    tipo: "SEM_PRECO", texto: `${item.nome}: preço da embalagem indisponível.`,
  }))
  const dados = {
    listaId: lista.id, versao: lista.versao, criada, periodo: lista.periodo, grupos, avisos,
    ...("custoEstimadoCentavos" in lista ? { custoEstimadoCentavos: lista.custoEstimadoCentavos } : {}),
  }
  const linhas = grupos.flatMap(({ fornecedor, itens }) => [
    fornecedor ?? "Sem fornecedor",
    ...itens.map((item) => `• ${item.insumo}: ${item.comprar}${item.motivo === "REPOSICAO_MINIMO" ? " (Reposição de mínimo)" : ""}`),
  ])
  if (typeof dados.custoEstimadoCentavos === "number") linhas.push(`Estimativa: ${dinheiro(dados.custoEstimadoCentavos)}`)
  linhas.push(...avisos.map((aviso) => aviso.texto))
  const texto = grupos.length
    ? [`🛒 Compras de ${dataBrasileira(lista.periodo.de)} a ${dataBrasileira(lista.periodo.ate)}`, ...linhas].join("\n")
    : "Nada a comprar para o período."
  return { dados, texto }
}

export async function consultarLista(assistente: ContextoConsultaAssistente, query: z.output<typeof esquemaQueryListaCompras>) {
  const de = hojeNoFuso(assistente.timezone)
  const ate = query.ate ?? somarDias(de, (query.dias ?? 7) - 1)
  if (ate < de || ate > somarDias(de, 30)) {
    throw new ErroDeNegocio(422, "PERIODO_INVALIDO", "Informe um período de 1 a 31 dias a partir de hoje.")
  }
  try {
    if (assistente.canal === "MCP") {
      const lista = await abrirListaExistente(assistente.tenantId, assistente, {
        de, ate, incluirPendentes: query.incluirPendentes ?? false,
      })
      if (!lista) {
        return {
          dados: { listaId: null, versao: null, criada: false, periodo: { de, ate }, grupos: [], avisos: [] },
          texto: "Nenhuma lista de compras para o período. Gere a lista no painel.",
        }
      }
      return apresentarLista(lista, false)
    }
    const { lista, criada } = await gerarOuAbrirLista(assistente.tenantId, assistente, {
      de, ate, incluirPendentes: query.incluirPendentes, novaVersao: false,
    }, { canal: "ASSISTENTE" })
    return apresentarLista(lista, criada)
  } catch (erro) {
    if (!(erro instanceof ErroDeNegocio) || erro.code !== "SEM_NECESSIDADE") throw erro
    return {
      dados: { listaId: null, versao: null, criada: false, periodo: { de, ate }, grupos: [], avisos: [] },
      texto: "Nada a comprar para o período.",
    }
  }
}
