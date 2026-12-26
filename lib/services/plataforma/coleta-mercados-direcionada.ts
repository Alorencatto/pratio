import { nomeProdutoContemMarca } from "@/lib/domain/comparativo-marcas-mercado-celulas"
import { textoCorrespondeAosAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import type { AoUsarIA } from "@/lib/domain/uso-tokens-ia"
import type { CodigoMercadoSalto } from "@/lib/generated/prisma/enums"
import { ADAPTADORES_MERCADO } from "@/lib/integrations/mercados/adaptadores"
import { tentarExtrairOfertasColetadasAssistidas } from "@/lib/integrations/mercados/assistencia-mercado"
import { ehUrlInexistente, esperar, fetchPadrao } from "@/lib/integrations/mercados/http-mercado"
import type { VariaveisAmbienteIA } from "@/lib/integrations/mercados/openrouter-free"
import {
  posProcessarOfertasCliComIA,
  type PlanoBuscaCli,
} from "@/lib/integrations/mercados/pipeline-ia-cli"
import { urlsDaSelecao } from "@/lib/integrations/mercados/urls-selecao"
import {
  ErroParserMercado,
  ORCAMENTO_EXECUCAO_MS,
  PAUSA_ENTRE_REQUISICOES_MS,
  type FetchMercado,
  type OfertaColetada,
} from "@/lib/integrations/mercados/tipos"
import { prisma } from "@/lib/prisma"

import type { ResultadoColetaMercado } from "./coleta-mercados"
import { garantirFontesDeMercado } from "./fontes-mercado"
import { gravarOfertaDeMercado } from "./gravar-oferta-mercado"

function filtrarOfertasDeterministico(ofertas: readonly OfertaColetada[], plano: PlanoBuscaCli): OfertaColetada[] {
  return ofertas.filter((oferta) => {
    if (!textoCorrespondeAosAlimentos(oferta.nome, plano.alimentos)) return false
    if (
      plano.marcasDesejadas.length > 0
      && !plano.marcasDesejadas.some((marca) => nomeProdutoContemMarca(oferta.nome, marca))
    ) {
      return false
    }
    if (
      plano.termosExcluidos.length > 0
      && plano.termosExcluidos.some((termo) => nomeProdutoContemMarca(oferta.nome, termo))
    ) {
      return false
    }
    return true
  })
}

/** Coleta só os alimentos pedidos. Não retoma nem encerra o ciclo semanal do catálogo. */
export async function executarColetaDirecionadaDeMercados(opcoes: {
  alimentos: readonly string[]
  fetchFn?: FetchMercado
  pausaMs?: number
  orcamentoMs?: number
  /** Opt-in só pela CLI: parser que falhou tenta Crawl4AI + LLM gratuita. A tela não usa. */
  iaAssistida?: boolean
  /** Inclui os mercados adicionais da CLI (Sonda, Max Atacadista e Delta). */
  incluirExtrasCli?: boolean
  /** Restringe a coleta a códigos específicos de mercado. */
  mercados?: readonly CodigoMercadoSalto[]
  /** Plano estruturado gerado pelo estágio 1 (pré-análise com IA) da CLI. */
  planoBusca?: PlanoBuscaCli
  /** Estágio 3 da CLI: pós-processamento com IA nas ofertas coletadas pelo crawler. */
  posProcessarIA?: boolean
  /** Mede tokens/custo de cada chamada de IA do pipeline. */
  aoUsarIA?: AoUsarIA
  /** Ambiente da IA da CLI (`--gateway` aponta para o Vercel AI Gateway). */
  envIA?: VariaveisAmbienteIA
  depsPipeline?: {
    extrairComCrawler?: (url: string) => Promise<OfertaColetada[]>
    posProcessar?: typeof posProcessarOfertasCliComIA
  }
}) {
  const fetchFn = opcoes.fetchFn ?? fetchPadrao
  const pausaMs = opcoes.pausaMs ?? PAUSA_ENTRE_REQUISICOES_MS
  const orcamentoMs = opcoes.orcamentoMs ?? ORCAMENTO_EXECUCAO_MS
  const iaAssistida = opcoes.iaAssistida ?? false
  const posProcessarIA = opcoes.posProcessarIA ?? false
  const aoUsarIA = opcoes.aoUsarIA
  const envIA = opcoes.envIA
  const depsIA = {
    ...(aoUsarIA ? { aoUsar: aoUsarIA } : {}),
    ...(envIA ? { env: envIA } : {}),
  }
  const extrairComCrawler = opcoes.depsPipeline?.extrairComCrawler
    ?? (aoUsarIA || envIA
      ? (url: string) => tentarExtrairOfertasColetadasAssistidas(url, depsIA)
      : tentarExtrairOfertasColetadasAssistidas)
  const posProcessar = opcoes.depsPipeline?.posProcessar
    ?? (aoUsarIA || envIA
      ? (plano: PlanoBuscaCli, ofertas: readonly OfertaColetada[]) =>
        posProcessarOfertasCliComIA(plano, ofertas, depsIA)
      : posProcessarOfertasCliComIA)

  const planoEfetivo: PlanoBuscaCli = opcoes.planoBusca ?? {
    alimentos: [...opcoes.alimentos],
    termosBusca: [...opcoes.alimentos],
    marcasDesejadas: [],
    termosExcluidos: [],
    origem: "deterministico",
  }

  const fontes = await garantirFontesDeMercado({
    incluirExtrasCli: opcoes.incluirExtrasCli,
    codigos: opcoes.mercados,
  })
  const resultados: ResultadoColetaMercado[] = []

  for (const fonte of fontes) {
    const adaptador = ADAPTADORES_MERCADO.find((item) => item.codigo === fonte.codigo)
    if (!adaptador) continue
    let coletaId: string | null = null
    try {
      const urls = urlsDaSelecao(fonte.codigo, await adaptador.listarUrls(fetchFn), planoEfetivo.termosBusca)
      const coleta = await prisma.coletaMercado.create({
        data: { fonteId: fonte.id, filaUrls: urls, cursorIndice: 0, produtosLidos: 0, status: "EM_ANDAMENTO" },
      })
      coletaId = coleta.id
      const inicio = Date.now()
      let cursor = 0
      let lidos = 0
      let falhasDeParser = 0
      const ofertasBrutas: OfertaColetada[] = []

      while (cursor < urls.length && Date.now() - inicio < orcamentoMs) {
        if (cursor > 0) await esperar(pausaMs)
        let ofertasLidas: OfertaColetada[] = []
        try {
          ofertasLidas = await adaptador.lerOfertas(fetchFn, urls[cursor]!, { cep: fonte.cep })
        } catch (erro) {
          if (erro instanceof ErroParserMercado) {
            const assistidas = iaAssistida ? await extrairComCrawler(urls[cursor]!) : []
            if (assistidas.length > 0) ofertasLidas = assistidas
            else falhasDeParser += 1
          } else if (!ehUrlInexistente(erro)) {
            throw erro
          }
        }
        ofertasBrutas.push(...ofertasLidas)
        cursor += 1
        await prisma.coletaMercado.update({
          where: { id: coleta.id },
          data: { cursorIndice: cursor, falhasDeParser },
        })
      }

      const ofertasFinais = posProcessarIA
        ? (await posProcessar(planoEfetivo, ofertasBrutas)).ofertas
        : filtrarOfertasDeterministico(ofertasBrutas, planoEfetivo)

      for (const oferta of ofertasFinais) {
        await gravarOfertaDeMercado(fonte.id, coleta.id, oferta)
        lidos += 1
      }

      const concluida = cursor >= urls.length
      const falhaParser = concluida && urls.length > 0 && falhasDeParser > 0
        && lidos === 0
        && (falhasDeParser === urls.length || falhasDeParser >= 3)
      const erroColeta = concluida
        ? falhaParser
          ? "Nenhuma oferta foi reconhecida nas páginas públicas; possível mudança de layout do site."
          : null
        : "A coleta direcionada não terminou no tempo desta execução."
      await prisma.coletaMercado.update({
        where: { id: coleta.id },
        data: concluida && !erroColeta
          ? { status: "CONCLUIDA", produtosLidos: lidos, concluidaEm: new Date(), erro: null }
          : { status: "FALHOU", produtosLidos: lidos, concluidaEm: new Date(), erro: erroColeta },
      })
      if (erroColeta) {
        await prisma.mercadoFonte.update({
          where: { id: fonte.id },
          data: { ultimaFalhaEm: new Date(), ultimoErro: erroColeta },
        })
      } else if (concluida) {
        await prisma.mercadoFonte.update({
          where: { id: fonte.id },
          data: { ultimoErro: null },
        })
      }
      resultados.push({
        codigo: fonte.codigo,
        acao: erroColeta ? "falhou" : "iniciar",
        produtosLidos: lidos,
        concluida: concluida && !erroColeta,
        ...(erroColeta ? { erro: erroColeta } : {}),
      })
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : "Falha na coleta do mercado."
      if (coletaId) {
        await prisma.coletaMercado.update({
          where: { id: coletaId },
          data: { status: "FALHOU", erro: mensagem, concluidaEm: new Date() },
        })
      }
      await prisma.mercadoFonte.update({
        where: { id: fonte.id },
        data: { ultimaFalhaEm: new Date(), ultimoErro: mensagem },
      })
      resultados.push({
        codigo: fonte.codigo,
        acao: "falhou",
        produtosLidos: 0,
        concluida: false,
        erro: mensagem,
      })
    }
  }

  return { resultados, falhas: resultados.filter((item) => item.acao === "falhou").length }
}
