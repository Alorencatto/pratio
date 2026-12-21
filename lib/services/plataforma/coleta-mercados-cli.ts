import { readFile } from "node:fs/promises"

import { alimentosDaListaTexto, unirAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { ORCAMENTO_EXECUCAO_MS } from "@/lib/integrations/mercados/tipos"

import { executarColetaDeMercados, type ResultadoColetaMercado } from "./coleta-mercados"
import { executarColetaDirecionadaDeMercados } from "./coleta-mercados-direcionada"

export type OpcoesColetaCli = {
  ajuda: boolean
  forcar: boolean
  umaVez: boolean
  ia: boolean
  alimentos: string[]
  lista?: string
}

const AJUDA = `Coleta os preços públicos de Super Pague Menos, São Vicente e Tenda em Salto/SP.

Uso:
  pnpm coleta:mercados
  pnpm coleta:mercados --forcar
  pnpm coleta:mercados --uma-vez
  pnpm coleta:mercados farinha
  pnpm coleta:mercados --alimento "farinha de trigo" --alimento acucar
  pnpm coleta:mercados --lista alimentos.txt
  pnpm coleta:mercados --ia

Opções:
  --forcar       inicia um ciclo novo se não houver coleta em andamento
  --uma-vez      respeita o orçamento de 240 s do cron e não percorre a fila inteira
  --alimento     coleta só esse alimento; pode repetir
  --lista        arquivo com um alimento por linha
  --ia           quando o parser falhar, tenta Crawl4AI + OpenRouter gratuito na página pública
  --ajuda        mostra esta ajuda

A leitura com --ia é opt-in, só usa modelos :free do OpenRouter e exige
CRAWL4AI_PYTHON apontando para um Python com crawl4ai instalado.
`

const FLAGS_COM_VALOR = new Set(["--alimento", "--lista"])
const FLAGS = new Set(["--ajuda", "-h", "--forcar", "--uma-vez", "--ia", ...FLAGS_COM_VALOR])

/** Lê as flags do disparo local da coleta. */
export function lerArgumentosDaColetaCli(argv: string[]): OpcoesColetaCli {
  const alimentos: string[] = []
  let lista: string | undefined
  let ajuda = false
  let forcar = false
  let umaVez = false
  let ia = false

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
    if (arg === "--alimento" || arg === "--lista") {
      const valor = argv[i + 1]
      if (!valor || valor.startsWith("-")) {
        throw new Error(`Informe o valor de ${arg}. Use --ajuda.`)
      }
      if (arg === "--alimento") alimentos.push(valor)
      else lista = valor
      i += 1
      continue
    }
    if (arg.startsWith("-") || FLAGS.has(arg)) {
      throw new Error(`Opção desconhecida: ${arg}. Use --ajuda.`)
    }
    alimentos.push(arg)
  }

  return { ajuda, forcar, umaVez, ia, alimentos, lista }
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
    desconectar?: () => Promise<void>
    escrever?: (texto: string) => void
    lerLista?: (caminho: string) => Promise<string>
  } = {},
): Promise<number> {
  const escrever = deps.escrever ?? ((texto) => console.info(texto))
  const executar = deps.executar ?? executarColetaDeMercados
  const executarDirecionada = deps.executarDirecionada ?? executarColetaDirecionadaDeMercados
  const lerLista = deps.lerLista ?? ((caminho) => readFile(caminho, "utf8"))
  const desconectar = deps.desconectar ?? (async () => {
    const { prisma } = await import("@/lib/prisma")
    await prisma.$disconnect()
  })

  try {
    const opcoes = lerArgumentosDaColetaCli(argv)
    if (opcoes.ajuda) {
      escrever(AJUDA.trimEnd())
      return 0
    }

    const alimentos = await alimentosPedidos(opcoes, lerLista)
    if (opcoes.lista && !alimentos.length) {
      throw new Error("A lista não tem nenhum alimento.")
    }

    const orcamentoMs = opcoes.umaVez ? ORCAMENTO_EXECUCAO_MS : Number.POSITIVE_INFINITY
    const resultado = alimentos.length
      ? await executarDirecionada({ alimentos, orcamentoMs, iaAssistida: opcoes.ia })
      : await executar({
          origem: opcoes.forcar ? "manual" : "cron",
          orcamentoMs,
          iaAssistida: opcoes.ia,
        })

    if (alimentos.length) escrever(`Coleta direcionada: ${alimentos.join(", ")}`)
    for (const item of resultado.resultados) escrever(linhaDoResultado(item))
    if (resultado.falhas > 0) {
      escrever(`Coleta encerrada com ${resultado.falhas} falha(s). Os outros mercados seguiram.`)
      return 1
    }
    escrever("Coleta encerrada.")
    return 0
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "Falha na coleta de mercados."
    console.warn(mensagem)
    return 1
  } finally {
    await desconectar()
  }
}
