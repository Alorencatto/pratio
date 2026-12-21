import { normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"
import { sugerirProdutosParaInsumo } from "@/lib/domain/sugestao-produto-mercado"
import { extrairTamanhoDoPacote } from "@/lib/domain/tamanho-pacote-mercado"
import { ADAPTADORES_MERCADO } from "@/lib/integrations/mercados/adaptadores"
import { extrairTamanhoDaPaginaPublica } from "@/lib/integrations/mercados/tamanho-pagina"
import type {
  CasoFalhaDouradaMercado,
  CasoIaAoVivoMercado,
  CasoPaginaDouradaMercado,
  CasoTamanhoDouradoMercado,
  ConjuntoDouradoMercado,
  SugestaoDouradaMercado,
} from "@/lib/schemas/conjunto-dourado-mercado"

export type ResultadoSugestaoCaso = {
  insumo: string
  sugeridos: { id: string; nome: string; confianca: string; relevante: boolean }[]
  total: number
  relevantes: number
  precisao: number
}

export type ResultadoTamanhoCaso = {
  id: string
  nome: string
  esperado: string
  obtido: string | null
  acertou: boolean
}

export type ResultadoPaginaCaso = {
  id: string
  esperado: string
  obtido: string | null
  acertouTamanho: boolean
  acertouComparavel: boolean
  acertouPreco: boolean
}

export type ResultadoFalhaCaso = {
  id: string
  mercado: string
  detectou: boolean
  mensagem: string | null
}

export type ResultadoAvaliacaoMotorMercado = {
  sugestoes: ResultadoSugestaoCaso[]
  tamanhos: ResultadoTamanhoCaso[]
  paginas: ResultadoPaginaCaso[]
  falhas: ResultadoFalhaCaso[]
  resumo: {
    sugestaoTotal: number
    sugestaoRelevantes: number
    sugestaoPrecisao: number
    tamanhoAcertos: number
    tamanhoTotal: number
    paginaAcertos: number
    paginaTotal: number
    falhasDetectadas: number
    falhasTotal: number
  }
  comparacaoBaseline: {
    sugestaoPrecisao: { antes: number; agora: number; deltaPontosPercentuais: number }
    tamanhoAcertos: { antes: number; agora: number; total: number }
    paginaAcertos: { antes: number; agora: number; total: number }
    falhasDetectadas: { antes: number; agora: number; total: number }
  }
}

function avaliarSugestao(caso: SugestaoDouradaMercado): ResultadoSugestaoCaso {
  const porId = new Map(caso.candidatos.map((candidato) => [candidato.id, candidato]))
  const sugeridos = sugerirProdutosParaInsumo(
    caso.insumo,
    caso.candidatos.map((candidato) => ({ id: candidato.id, nome: candidato.nome })),
    8,
  ).map((sugestao) => ({
    id: sugestao.id,
    nome: sugestao.nome,
    confianca: sugestao.confianca,
    relevante: porId.get(sugestao.id)?.relevante ?? false,
  }))
  const relevantes = sugeridos.filter((item) => item.relevante).length
  return {
    insumo: caso.insumo,
    sugeridos,
    total: sugeridos.length,
    relevantes,
    precisao: sugeridos.length ? relevantes / sugeridos.length : 1,
  }
}

function avaliarTamanho(caso: CasoTamanhoDouradoMercado): ResultadoTamanhoCaso {
  const obtido = extrairTamanhoDoPacote(caso.nome)
  const esperado = `${caso.quantidadeBase} ${caso.unidadeBase}`
  const acertou = obtido?.quantidadeBase === caso.quantidadeBase && obtido.unidadeBase === caso.unidadeBase
  return {
    id: caso.id,
    nome: caso.nome,
    esperado,
    obtido: obtido ? `${obtido.quantidadeBase} ${obtido.unidadeBase}` : null,
    acertou,
  }
}

function avaliarPagina(caso: CasoPaginaDouradaMercado): ResultadoPaginaCaso {
  const tamanhoPagina = extrairTamanhoDaPaginaPublica(caso.html, caso.url)
  const oferta = normalizarOfertaDeMercado(caso.precoCentavos, caso.nome, caso.unidadeInsumo, { tamanhoPagina })
  const esperadoPreco = caso.precoPorUnidadeBaseCentavos
  const acertouPreco =
    esperadoPreco === null
      ? oferta.precoPorUnidadeBaseCentavos === null
      : oferta.precoPorUnidadeBaseCentavos !== null
        && Math.abs(oferta.precoPorUnidadeBaseCentavos - esperadoPreco) <= 0.0001
  const acertouTamanho = oferta.quantidadeBase === caso.quantidadeBase && oferta.unidadeBase === (caso.quantidadeBase === null ? null : caso.unidadeInsumo)
  const acertouComparavel = oferta.comparavel === caso.comparavel
  return {
    id: caso.id,
    esperado: `${caso.tamanhoTexto ?? "sem tamanho"} · ${caso.comparavel ? "comparável" : "não comparável"}`,
    obtido: `${tamanhoPagina ?? "sem tamanho"} · ${oferta.comparavel ? "comparável" : "não comparável"}`,
    acertouTamanho,
    acertouComparavel,
    acertouPreco,
  }
}

async function avaliarFalha(caso: CasoFalhaDouradaMercado): Promise<ResultadoFalhaCaso> {
  const adaptador = ADAPTADORES_MERCADO.find((item) => item.codigo === caso.mercado)
  if (!adaptador) {
    return { id: caso.id, mercado: caso.mercado, detectou: false, mensagem: "adaptador ausente" }
  }
  try {
    await adaptador.lerOfertas(async () => new Response(caso.html, { status: 200 }), caso.url)
    return { id: caso.id, mercado: caso.mercado, detectou: false, mensagem: null }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro)
    const detectou = erro instanceof Error
      && (erro.name === caso.erroEsperado || mensagem.toLowerCase().includes(caso.erroEsperado.toLowerCase()))
    return { id: caso.id, mercado: caso.mercado, detectou, mensagem }
  }
}

/** Avalia o conjunto dourado offline com as regras atuais e compara ao baseline gravado. */
export async function avaliarMotorMercado(conjunto: ConjuntoDouradoMercado): Promise<ResultadoAvaliacaoMotorMercado> {
  const sugestoes = conjunto.sugestoes.map(avaliarSugestao)
  const tamanhos = conjunto.tamanhos.map(avaliarTamanho)
  const paginas = conjunto.paginas.map(avaliarPagina)
  const falhas = await Promise.all(conjunto.falhas.map(avaliarFalha))

  const sugestaoTotal = sugestoes.reduce((total, item) => total + item.total, 0)
  const sugestaoRelevantes = sugestoes.reduce((total, item) => total + item.relevantes, 0)
  const sugestaoPrecisao = sugestaoTotal ? sugestaoRelevantes / sugestaoTotal : 1
  const tamanhoAcertos = tamanhos.filter((item) => item.acertou).length
  const paginaAcertos = paginas.filter((item) => item.acertouTamanho && item.acertouComparavel && item.acertouPreco).length
  const falhasDetectadas = falhas.filter((item) => item.detectou).length

  return {
    sugestoes,
    tamanhos,
    paginas,
    falhas,
    resumo: {
      sugestaoTotal,
      sugestaoRelevantes,
      sugestaoPrecisao,
      tamanhoAcertos,
      tamanhoTotal: tamanhos.length,
      paginaAcertos,
      paginaTotal: paginas.length,
      falhasDetectadas,
      falhasTotal: falhas.length,
    },
    comparacaoBaseline: {
      sugestaoPrecisao: {
        antes: conjunto.baseline.sugestaoPrecisao,
        agora: sugestaoPrecisao,
        deltaPontosPercentuais: Math.round((sugestaoPrecisao - conjunto.baseline.sugestaoPrecisao) * 10_000) / 100,
      },
      tamanhoAcertos: { antes: conjunto.baseline.tamanhoAcertos, agora: tamanhoAcertos, total: tamanhos.length },
      paginaAcertos: { antes: conjunto.baseline.paginaAcertos, agora: paginaAcertos, total: paginas.length },
      falhasDetectadas: { antes: conjunto.baseline.falhasDetectadas, agora: falhasDetectadas, total: falhas.length },
    },
  }
}

export type ResultadoAssistidoAoVivo = {
  id: string
  url: string
  mercado: string
  ok: boolean
  nome: string | null
  precoCentavos: number | null
  tamanhoTexto: string | null
  quantidadeBase: number | null
  unidadeBase: string | null
  acertouNome: boolean
  acertouPreco: boolean
  acertouTamanho: boolean
  modelo: string | null
  custoCentavos: number
  latenciaMs: number
  erro: string | null
}

export async function avaliarCasosAssistidosAoVivo(
  casos: readonly CasoIaAoVivoMercado[],
  extrair: (url: string) => Promise<{
    nome: string
    precoCentavos: number
    tamanhoTexto: string | null
    quantidadeBase: number | null
    unidadeBase: string | null
    modelo: string
    custoCentavos: number
    latenciaMs: number
  }>,
  maxCasos = 3,
): Promise<ResultadoAssistidoAoVivo[]> {
  const resultados: ResultadoAssistidoAoVivo[] = []
  for (const caso of casos.slice(0, Math.max(0, maxCasos))) {
    const inicio = Date.now()
    try {
      const obtido = await extrair(caso.url)
      const acertouTamanho = caso.tamanhoEsperado === null
        ? obtido.quantidadeBase === null
        : obtido.quantidadeBase === caso.tamanhoEsperado.quantidadeBase
          && obtido.unidadeBase === caso.tamanhoEsperado.unidadeBase
      resultados.push({
        id: caso.id,
        url: caso.url,
        mercado: caso.mercado,
        ok: true,
        nome: obtido.nome,
        precoCentavos: obtido.precoCentavos,
        tamanhoTexto: obtido.tamanhoTexto,
        quantidadeBase: obtido.quantidadeBase,
        unidadeBase: obtido.unidadeBase,
        acertouNome: obtido.nome.toLowerCase().includes(caso.nomeContem.toLowerCase()),
        acertouPreco: obtido.precoCentavos === caso.precoCentavosEsperado,
        acertouTamanho,
        modelo: obtido.modelo,
        custoCentavos: obtido.custoCentavos,
        latenciaMs: obtido.latenciaMs,
        erro: null,
      })
    } catch (erro) {
      resultados.push({
        id: caso.id,
        url: caso.url,
        mercado: caso.mercado,
        ok: false,
        nome: null,
        precoCentavos: null,
        tamanhoTexto: null,
        quantidadeBase: null,
        unidadeBase: null,
        acertouNome: false,
        acertouPreco: false,
        acertouTamanho: false,
        modelo: null,
        custoCentavos: 0,
        latenciaMs: Date.now() - inicio,
        erro: erro instanceof Error ? erro.message : String(erro),
      })
    }
  }
  return resultados
}
