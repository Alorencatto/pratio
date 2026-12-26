import { readFile } from "node:fs/promises"

import { alimentosDaListaTexto, unirAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { linhasUsoPipelineColetaIA, type RegistroUsoTokensIA } from "@/lib/domain/uso-tokens-ia"
import type { CodigoMercadoSalto } from "@/lib/generated/prisma/enums"
import { ambienteIaGateway, exigirChaveIaGateway } from "@/lib/integrations/mercados/ia-mercado"
import type { VariaveisAmbienteIA } from "@/lib/integrations/mercados/openrouter-free"
import { analisarRequisicaoCliComIA } from "@/lib/integrations/mercados/pipeline-ia-cli"
import { ORCAMENTO_EXECUCAO_MS } from "@/lib/integrations/mercados/tipos"

import { executarColetaDeMercados, type ResultadoColetaMercado } from "./coleta-mercados"
import { executarColetaDirecionadaDeMercados } from "./coleta-mercados-direcionada"
import { criarMedidorUsoIA } from "./uso-tokens-ia"

const MERCADOS_VALIDOS: ReadonlySet<CodigoMercadoSalto> = new Set([
  "PAGUE_MENOS",
  "SAO_VICENTE",
  "TENDA",
  "SONDA",
  "MAX_ATACADISTA",
  "DELTA",
])

export type OpcoesColetaCli = {
  ajuda: boolean
  forcar: boolean
  umaVez: boolean
  ia: boolean
  gateway: boolean
  alimentos: string[]
  mercados: CodigoMercadoSalto[]
  lista?: string
}

const AJUDA = `Coleta os preços públicos de mercados via CLI (Pague Menos, São Vicente, Tenda, Sonda, Max Atacadista e Delta).

Uso:
  pnpm coleta:mercados
  pnpm coleta:mercados --forcar
  pnpm coleta:mercados --uma-vez
  pnpm coleta:mercados "farinha de trigo dona benta" --ia
  pnpm coleta:mercados --alimento "farinha de trigo" --mercado SONDA --mercado DELTA --ia
  pnpm coleta:mercados --lista alimentos.txt --ia
  pnpm coleta:mercados --lista alimentos.txt --gateway

Opções:
  --forcar       inicia um ciclo novo se não houver coleta em andamento
  --uma-vez      respeita o orçamento de 240 s do cron e não percorre a fila inteira
  --alimento     texto/alimento a coletar; pode repetir
  --mercado      restringe a um mercado (PAGUE_MENOS, SAO_VICENTE, TENDA, SONDA, MAX_ATACADISTA, DELTA); pode repetir
  --lista        arquivo com um alimento por linha
  --ia           ativa o pipeline completo: pré-análise do texto com IA -> crawler (Crawl4AI) -> pós-processamento com IA
  --gateway      igual a --ia, usando o Vercel AI Gateway e os créditos da conta
  --ajuda        mostra esta ajuda

O pipeline --ia é opt-in na CLI, só usa modelos :free do OpenRouter, respeita robots.txt
e exige CRAWL4AI_PYTHON apontando para um Python com crawl4ai instalado quando acionar o crawler.
--gateway também é opt-in, gasta créditos do Vercel AI Gateway e exige AI_GATEWAY_API_KEY no .env.
Ao final, imprime o total de tokens de cada etapa (pré-análise, extração do crawler e pós-processamento).
`

const FLAGS_COM_VALOR = new Set(["--alimento", "--lista", "--mercado"])
const FLAGS = new Set(["--ajuda", "-h", "--forcar", "--uma-vez", "--ia", "--gateway", ...FLAGS_COM_VALOR])

function normalizarCodigoMercado(valor: string): CodigoMercadoSalto {
  const codigo = valor.trim().toUpperCase().replace(/-/g, "_") as CodigoMercadoSalto
  if (!MERCADOS_VALIDOS.has(codigo)) {
    throw new Error(
      `Mercado desconhecido: ${valor}. Use: ${[...MERCADOS_VALIDOS].join(", ")}.`,
    )
  }
  return codigo
}

/** Lê as flags do disparo local da coleta. */
export function lerArgumentosDaColetaCli(argv: string[]): OpcoesColetaCli {
  const alimentos: string[] = []
  const mercados: CodigoMercadoSalto[] = []
  let lista: string | undefined
  let ajuda = false
  let forcar = false
  let umaVez = false
  let ia = false
  let gateway = false

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === "--ajuda" || arg === "-h") {
      ajuda = true
      continue
    }
    if (arg === "--forcar") {
      forcar = true
      continue
    }
    if (arg === "--uma-vez") {
      umaVez = true
      continue
    }
    if (arg === "--ia") {
      ia = true
      continue
    }
    if (arg === "--gateway") {
      ia = true
      gateway = true
      continue
    }
    if (arg === "--alimento" || arg === "--lista" || arg === "--mercado") {
      const valor = argv[i + 1]
      if (!valor || valor.startsWith("-")) {
        throw new Error(`Informe o valor de ${arg}. Use --ajuda.`)
      }
      if (arg === "--alimento") alimentos.push(valor)
      else if (arg === "--mercado") {
        const codigo = normalizarCodigoMercado(valor)
        if (!mercados.includes(codigo)) mercados.push(codigo)
      } else lista = valor
      i += 1
      continue
    }
    if (arg.startsWith("-") || FLAGS.has(arg)) {
      throw new Error(`Opção desconhecida: ${arg}. Use --ajuda.`)
    }
    alimentos.push(arg)
  }

  return { ajuda, forcar, umaVez, ia, gateway, alimentos, mercados, lista }
}

function linhaDoResultado(item: ResultadoColetaMercado): string {
  if (item.acao === "falhou") return `${item.codigo}: falhou: ${item.erro ?? "erro desconhecido"}`
  if (item.acao === "pular") return `${item.codigo}: pulado (ciclo semanal ainda vigente)`
  const estado = item.concluida ? "concluída" : "incompleta"
  return `${item.codigo}: ${item.acao}, ${item.produtosLidos} ofertas, ${estado}`
}

async function alimentosPedidos(opcoes: OpcoesColetaCli, lerLista: (caminho: string) => Promise<string>) {
  const daLista = opcoes.lista ? alimentosDaListaTexto(await lerLista(opcoes.lista)) : []
  return unirAlimentos(opcoes.alimentos, daLista)
}

/** Dispara a coleta compartilhada pela linha de comando. Não altera custo de insumo. */
export async function executarColetaPelaLinhaDeComando(
  argv: string[],
  deps: {
    executar?: typeof executarColetaDeMercados
    executarDirecionada?: typeof executarColetaDirecionadaDeMercados
    analisarRequisicao?: typeof analisarRequisicaoCliComIA
    desconectar?: () => Promise<void>
    escrever?: (texto: string) => void
    lerLista?: (caminho: string) => Promise<string>
    registrarUso?: (registro: RegistroUsoTokensIA) => Promise<void> | void
    execucaoId?: string
    env?: VariaveisAmbienteIA
  } = {},
): Promise<number> {
  const escrever = deps.escrever ?? ((texto) => console.info(texto))
  const medidor = criarMedidorUsoIA({
    origem: "CLI_COLETA",
    ...(deps.execucaoId ? { execucaoId: deps.execucaoId } : {}),
    ...(deps.registrarUso ? { registrar: deps.registrarUso } : {}),
  })
  const executar = deps.executar ?? executarColetaDeMercados
  const executarDirecionada = deps.executarDirecionada ?? executarColetaDirecionadaDeMercados
  const analisarRequisicao = deps.analisarRequisicao ?? analisarRequisicaoCliComIA
  const lerLista = deps.lerLista ?? ((caminho) => readFile(caminho, "utf8"))
  const desconectar = deps.desconectar ?? (async () => {
    const { prisma } = await import("@/lib/prisma")
    await prisma.$disconnect()
  })

  let imprimirUso: (() => void) | undefined
  try {
    const opcoes = lerArgumentosDaColetaCli(argv)
    if (opcoes.ajuda) {
      escrever(AJUDA.trimEnd())
      return 0
    }
    const envIA = opcoes.gateway ? ambienteIaGateway(deps.env ?? process.env) : undefined
    if (envIA) exigirChaveIaGateway(envIA)
    imprimirUso = () => {
      if (!opcoes.ia) return
      for (const linha of linhasUsoPipelineColetaIA(medidor.execucaoId, medidor.registros)) escrever(linha)
    }

    const alimentos = await alimentosPedidos(opcoes, lerLista)
    if (opcoes.lista && !alimentos.length) {
      throw new Error("A lista não tem nenhum alimento.")
    }

    const orcamentoMs = opcoes.umaVez ? ORCAMENTO_EXECUCAO_MS : Number.POSITIVE_INFINITY
    const mercados = opcoes.mercados.length ? opcoes.mercados : undefined

    let resultado: { resultados: ResultadoColetaMercado[]; falhas: number }
    if (alimentos.length) {
      const planoBusca = opcoes.ia
        ? await analisarRequisicao(alimentos, {
          aoUsar: medidor.aoUsar,
          ...(envIA ? { env: envIA } : {}),
        })
        : undefined
      if (planoBusca) {
        const resumoMarcas = planoBusca.marcasDesejadas.length
          ? ` · marcas: ${planoBusca.marcasDesejadas.join(", ")}`
          : ""
        escrever(
          `Pré-análise (${planoBusca.origem}${planoBusca.modelo ? `/${planoBusca.modelo}` : ""}): ${planoBusca.alimentos.join(", ")}${resumoMarcas}`,
        )
        if (planoBusca.aviso) escrever(`Aviso pré-análise IA: ${planoBusca.aviso}`)
      }
      resultado = await executarDirecionada({
        alimentos: planoBusca?.alimentos ?? alimentos,
        orcamentoMs,
        iaAssistida: opcoes.ia,
        incluirExtrasCli: true,
        ...(mercados ? { mercados } : {}),
        ...(planoBusca ? { planoBusca } : {}),
        ...(opcoes.ia ? { posProcessarIA: true, aoUsarIA: medidor.aoUsar } : {}),
        ...(envIA ? { envIA } : {}),
      })
    } else {
      resultado = await executar({
        origem: opcoes.forcar ? "manual" : "cron",
        orcamentoMs,
        iaAssistida: opcoes.ia,
        incluirExtrasCli: true,
        ...(mercados ? { mercados } : {}),
        ...(opcoes.ia ? { aoUsarIA: medidor.aoUsar } : {}),
        ...(envIA ? { envIA } : {}),
      })
    }

    if (alimentos.length) escrever(`Coleta direcionada: ${alimentos.join(", ")}`)
    for (const item of resultado.resultados) escrever(linhaDoResultado(item))
    imprimirUso?.()
    if (resultado.falhas > 0) {
      escrever(`Coleta encerrada com ${resultado.falhas} falha(s). Os outros mercados seguiram.`)
      return 1
    }
    escrever("Coleta encerrada.")
    return 0
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "Falha na coleta de mercados."
    console.warn(mensagem)
    imprimirUso?.()
    return 1
  } finally {
    await desconectar()
  }
}
