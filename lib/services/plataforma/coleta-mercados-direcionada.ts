import { textoCorrespondeAosAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { ADAPTADORES_MERCADO } from "@/lib/integrations/mercados/adaptadores"
import { tentarExtrairOfertaColetadaAssistida } from "@/lib/integrations/mercados/assistencia-mercado"
import { ehUrlInexistente, esperar, fetchPadrao } from "@/lib/integrations/mercados/http-mercado"
import { urlPesquisaSaoVicente } from "@/lib/integrations/mercados/sao-vicente"
import {
  ErroParserMercado,
  ORCAMENTO_EXECUCAO_MS,
  PAUSA_ENTRE_REQUISICOES_MS,
  type FetchMercado,
} from "@/lib/integrations/mercados/tipos"
import { prisma } from "@/lib/prisma"

import type { ResultadoColetaMercado } from "./coleta-mercados"
import { garantirFontesDeSalto } from "./fontes-mercado"
import { gravarOfertaDeMercado } from "./gravar-oferta-mercado"

function urlsDaSelecao(codigo: string, urls: string[], alimentos: readonly string[]): string[] {
  if (codigo === "SAO_VICENTE") return alimentos.map((alimento) => urlPesquisaSaoVicente(alimento))
  return urls.filter((url) => textoCorrespondeAosAlimentos(url, alimentos))
}

/** Coleta só os alimentos pedidos. Não retoma nem encerra o ciclo semanal do catálogo. */
export async function executarColetaDirecionadaDeMercados(opcoes: {
  alimentos: readonly string[]
  fetchFn?: FetchMercado
  pausaMs?: number
  orcamentoMs?: number
  /** Opt-in só pela CLI: parser que falhou tenta Crawl4AI + LLM gratuita. A tela não usa. */
  iaAssistida?: boolean
}) {
  const fetchFn = opcoes.fetchFn ?? fetchPadrao
  const pausaMs = opcoes.pausaMs ?? PAUSA_ENTRE_REQUISICOES_MS
  const orcamentoMs = opcoes.orcamentoMs ?? ORCAMENTO_EXECUCAO_MS
  const iaAssistida = opcoes.iaAssistida ?? false
  const fontes = await garantirFontesDeSalto()
  const resultados: ResultadoColetaMercado[] = []

  for (const fonte of fontes) {
    const adaptador = ADAPTADORES_MERCADO.find((item) => item.codigo === fonte.codigo)
    if (!adaptador) continue
    let coletaId: string | null = null
    try {
      const urls = urlsDaSelecao(fonte.codigo, await adaptador.listarUrls(fetchFn), opcoes.alimentos)
      const coleta = await prisma.coletaMercado.create({
        data: { fonteId: fonte.id, filaUrls: urls, cursorIndice: 0, produtosLidos: 0, status: "EM_ANDAMENTO" },
      })
      coletaId = coleta.id
      const inicio = Date.now()
      let cursor = 0
      let lidos = 0
      let falhasDeParser = 0
      while (cursor < urls.length && Date.now() - inicio < orcamentoMs) {
        if (cursor > 0) await esperar(pausaMs)
        let ofertasLidas: Awaited<ReturnType<typeof adaptador.lerOfertas>> = []
        try {
          ofertasLidas = await adaptador.lerOfertas(fetchFn, urls[cursor]!)
        } catch (erro) {
          if (erro instanceof ErroParserMercado) {
            const assistida = iaAssistida
              ? await tentarExtrairOfertaColetadaAssistida(urls[cursor]!)
              : null
            if (assistida) ofertasLidas = [assistida]
            else falhasDeParser += 1
          } else if (!ehUrlInexistente(erro)) {
            throw erro
          }
        }
        const ofertas = ofertasLidas.filter((oferta) => textoCorrespondeAosAlimentos(oferta.nome, opcoes.alimentos))
        for (const oferta of ofertas) {
          await gravarOfertaDeMercado(fonte.id, coleta.id, oferta)
          lidos += 1
        }
        cursor += 1
        await prisma.coletaMercado.update({
          where: { id: coleta.id },
          data: { cursorIndice: cursor, produtosLidos: lidos, falhasDeParser },
        })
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
          ? { status: "CONCLUIDA", concluidaEm: new Date(), erro: null }
          : { status: "FALHOU", concluidaEm: new Date(), erro: erroColeta },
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
