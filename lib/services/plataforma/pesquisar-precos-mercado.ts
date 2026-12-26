import { analisarPrecosMercado, type OfertaParaAnalise } from "@/lib/domain/analise-precos-mercado"
import { textoCorrespondeAosAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { ADAPTADORES_MERCADO } from "@/lib/integrations/mercados/adaptadores"
import { tentarExtrairOfertasColetadasAssistidas } from "@/lib/integrations/mercados/assistencia-mercado"
import { extrairMarkdownPublicoComCrawl4Ai } from "@/lib/integrations/mercados/crawl4ai-publico"
import { ehUrlInexistente, esperar } from "@/lib/integrations/mercados/http-mercado"
import { posProcessarOfertasCliComIA } from "@/lib/integrations/mercados/pipeline-ia-cli"
import { ErroParserMercado, PAUSA_ENTRE_REQUISICOES_MS, type FetchMercado, type OfertaColetada } from "@/lib/integrations/mercados/tipos"
import { urlsDaSelecao } from "@/lib/integrations/mercados/urls-selecao"
import type { ConfiguracaoPesquisaMercadoData } from "@/lib/schemas/pesquisa-mercado"

import { TODAS_FONTES_MERCADO, type DefinicaoFonteMercado } from "./fontes-mercado"
import { criarMedidorUsoIA } from "./uso-tokens-ia"

const LIMITE_PAGINAS = 75
const LIMITE_OFERTAS_IA = 25
const TEMPO_MERCADO_MS = 50_000
const ENV_IA = { ...process.env, IA_TIMEOUT_MS: "10000", IA_MERCADO_PROVEDOR: "openrouter" }

async function lerMercado(
  fonte: DefinicaoFonteMercado,
  config: ConfiguracaoPesquisaMercadoData,
  aoUsar: ReturnType<typeof criarMedidorUsoIA>["aoUsar"],
) {
  const adaptador = ADAPTADORES_MERCADO.find((item) => item.codigo === fonte.codigo)!
  const sinal = AbortSignal.timeout(TEMPO_MERCADO_MS)
  const origens = new Set([new URL(fonte.urlBase).origin])
  if (fonte.codigo === "TENDA") origens.add("https://api.tendaatacado.com.br")
  const buscar: FetchMercado = (url, init) => {
    if (!origens.has(new URL(url).origin)) throw new Error("Endereço fora do mercado selecionado.")
    const sinais = init?.signal ? [sinal, init.signal] : [sinal]
    return fetch(url, { ...init, redirect: "error", signal: AbortSignal.any(sinais), cache: "no-store" })
  }
  const brutas = new Map<string, OfertaColetada>()
  const avisos: string[] = []
  let falhas = 0
  let tentouCrawler = false

  try {
    const precisaCatalogo = fonte.codigo !== "SAO_VICENTE" && fonte.codigo !== "SONDA"
    const catalogo = precisaCatalogo ? await adaptador.listarUrls(buscar, config.cep) : []
    const urls = [...new Set(urlsDaSelecao(fonte.codigo, catalogo, config.alimentos))]
    if (urls.length > LIMITE_PAGINAS) avisos.push("A pesquisa atingiu o limite de páginas. Refine os alimentos para ampliar a cobertura por item.")

    for (const [indice, url] of urls.slice(0, LIMITE_PAGINAS).entries()) {
      sinal.throwIfAborted()
      if (indice > 0) await esperar(PAUSA_ENTRE_REQUISICOES_MS)
      let ofertas: OfertaColetada[] = []
      try {
        ofertas = await adaptador.lerOfertas(buscar, url, { cep: config.cep })
      } catch (erro) {
        if (sinal.aborted) throw erro
        if (ehUrlInexistente(erro)) continue
        if (erro instanceof ErroParserMercado && config.usarIa && !tentouCrawler) {
          tentouCrawler = true
          ofertas = await tentarExtrairOfertasColetadasAssistidas(url, {
            env: ENV_IA,
            crawl4ai: (alvo) => extrairMarkdownPublicoComCrawl4Ai(alvo, { timeoutMs: 15_000 }),
            aoUsar,
          })
        }
        if (ofertas.length === 0) falhas += 1
      }
      for (const oferta of ofertas) {
        if (textoCorrespondeAosAlimentos(oferta.nome, config.alimentos)) brutas.set(oferta.codigoExterno, oferta)
      }
    }
  } catch (erro) {
    avisos.push(sinal.aborted ? "O mercado atingiu o tempo limite." : erro instanceof Error ? erro.message : "Não foi possível consultar o mercado.")
  }
  if (falhas > 0) avisos.push(`${falhas} página(s) sem leitura de ofertas.`)

  let ofertas = [...brutas.values()]
  if (config.usarIa && ofertas.length > 0) {
    const lote = ofertas.slice(0, LIMITE_OFERTAS_IA)
    const resultado = await posProcessarOfertasCliComIA({
      alimentos: config.alimentos,
      termosBusca: config.alimentos,
      marcasDesejadas: [],
      termosExcluidos: [],
      origem: "deterministico",
    }, lote, { env: ENV_IA, aoUsar })
    const aprovadas = new Set(resultado.ofertas.map((oferta) => oferta.codigoExterno))
    ofertas = [...lote.filter((oferta) => aprovadas.has(oferta.codigoExterno)), ...ofertas.slice(LIMITE_OFERTAS_IA)]
    if (resultado.aviso) avisos.push("Filtro por IA indisponível. Foram usados os critérios por nome e tipo de produto.")
    if (brutas.size > LIMITE_OFERTAS_IA) avisos.push("O filtro por IA foi aplicado a até 25 ofertas deste mercado.")
  }

  return { mercado: fonte.nome, ofertas, avisos }
}

export async function pesquisarPrecosMercado(config: ConfiguracaoPesquisaMercadoData) {
  const medidor = criarMedidorUsoIA({ origem: "PAINEL_PESQUISA" })
  const fontes = TODAS_FONTES_MERCADO.filter((fonte) => config.mercados.includes(fonte.codigo))
  const mercados = await Promise.all(fontes.map((fonte) => lerMercado(fonte, config, medidor.aoUsar)))
  const coletadoEm = new Date()
  const ofertas: OfertaParaAnalise[] = mercados.flatMap(({ mercado, ofertas }) => ofertas.map((oferta) => ({
    ...oferta,
    id: `${mercado}:${oferta.codigoExterno}`,
    mercado,
    coletadoEm,
    tamanhoTexto: oferta.tamanhoPagina ?? null,
  })))
  const resumoIA = medidor.resumir()
  return {
    mercados: mercados.map(({ mercado, ofertas, avisos }) => ({ mercado, total: ofertas.length, avisos })),
    itens: config.alimentos.map((alimento) => ({ alimento, ...analisarPrecosMercado(alimento, ofertas) })),
    usoIA: {
      execucaoId: medidor.execucaoId,
      total: resumoIA.total,
      porEtapa: resumoIA.porEtapa,
    },
  }
}

export type ResultadoPesquisaMercado = Awaited<ReturnType<typeof pesquisarPrecosMercado>>
