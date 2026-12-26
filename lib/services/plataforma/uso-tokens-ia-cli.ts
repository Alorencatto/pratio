import {
  formatarCentavosUsoIA,
  formatarNumeroUsoIA,
  formatarTotaisUsoIA,
  type ExecucaoUsoIA,
  type GrupoUsoIA,
} from "@/lib/domain/uso-tokens-ia"

import { consultarUsoTokensIA, type RelatorioUsoTokensIA } from "./uso-tokens-ia"

const AJUDA = `Mostra o uso de tokens de IA registrado nas execuções da CLI e da pesquisa de mercado.
Exemplos:
  pnpm uso:ia
  pnpm uso:ia --desde 2026-12-01 --ate 2026-12-22
  pnpm uso:ia --origem CLI_COLETA --execucoes 5
  pnpm uso:ia --json

Opções:
  --desde YYYY-MM-DD   data inicial (UTC, inclusiva)
  --ate YYYY-MM-DD     data final (UTC, inclusiva)
  --origem NOME        filtra por origem (CLI_COLETA, CLI_ANALISE, PAINEL_PESQUISA)
  --execucoes N        quantas execuções recentes listar (padrão 10)
  --json               imprime o relatório em JSON
  --ajuda              mostra esta ajuda`

export type OpcoesRelatorioUsoIA = {
  ajuda: boolean
  desde?: string
  ate?: string
  origem?: string
  execucoes: number
  json: boolean
}

function dataUtc(valor: string, campo: string, fimDoDia: boolean): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    throw new Error(`Informe ${campo} no formato YYYY-MM-DD.`)
  }
  const data = new Date(`${valor}T${fimDoDia ? "23:59:59.999" : "00:00:00.000"}Z`)
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== valor) {
    throw new Error(`Data inválida em ${campo}: ${valor}.`)
  }
  return data
}

export function lerArgumentosDoRelatorioUsoIA(argv: string[]): OpcoesRelatorioUsoIA {
  const opcoes: OpcoesRelatorioUsoIA = { ajuda: false, execucoes: 10, json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === "--ajuda" || arg === "-h") {
      opcoes.ajuda = true
      continue
    }
    if (arg === "--json") {
      opcoes.json = true
      continue
    }
    if (arg === "--desde" || arg === "--ate" || arg === "--origem" || arg === "--execucoes") {
      const valor = argv[i + 1]
      const aceitaNegativo = arg === "--execucoes"
      if (!valor || (!aceitaNegativo && valor.startsWith("-"))) {
        throw new Error(`Informe o valor de ${arg}.`)
      }
      if (arg === "--desde") opcoes.desde = valor
      if (arg === "--ate") opcoes.ate = valor
      if (arg === "--origem") opcoes.origem = valor
      if (arg === "--execucoes") {
        const numero = Number(valor)
        if (!Number.isInteger(numero) || numero < 0) {
          throw new Error("Informe um número inteiro não negativo em --execucoes.")
        }
        opcoes.execucoes = numero
      }
      i += 1
      continue
    }
    throw new Error(`Opção desconhecida: ${arg}. Use --ajuda.`)
  }
  return opcoes
}

function formatarGrupo(grupo: GrupoUsoIA): string {
  return `${grupo.chave.padEnd(28)} ${String(grupo.chamadas).padStart(6)} ${formatarNumeroUsoIA(grupo.tokensEntrada).padStart(10)} ${formatarNumeroUsoIA(grupo.tokensSaida).padStart(10)} ${formatarNumeroUsoIA(grupo.tokensTotal).padStart(10)} ${formatarCentavosUsoIA(grupo.custoCentavos).padStart(10)}`
}

function linhasGrupos(titulo: string, grupos: GrupoUsoIA[]): string[] {
  if (!grupos.length) return []
  return [
    `${titulo}:`,
    `  ${"chave".padEnd(28)} ${"chamadas".padStart(6)} ${"entrada".padStart(10)} ${"saída".padStart(10)} ${"total".padStart(10)} ${"custo".padStart(10)}`,
    ...grupos.map((grupo) => `  ${formatarGrupo(grupo)}`),
  ]
}

function formatarExecucao(execucao: ExecucaoUsoIA): string {
  const tokens = `${formatarNumeroUsoIA(execucao.tokensTotal)} tokens (${formatarNumeroUsoIA(execucao.tokensEntrada)}+${formatarNumeroUsoIA(execucao.tokensSaida)})`
  return `${execucao.inicioEm.toISOString()}  ${execucao.origem} (${execucao.execucaoId})  ${execucao.chamadas} chamada(s)  ${tokens}  ${formatarCentavosUsoIA(execucao.custoCentavos)}  etapas: ${execucao.etapas.join(", ")}`
}

function montarRelatorio(
  relatorio: RelatorioUsoTokensIA,
  opcoes: OpcoesRelatorioUsoIA,
  periodo: { desde?: string; ate?: string },
): string {
  const linhas: string[] = []
  if (opcoes.json) {
    return JSON.stringify({
      geradoEm: new Date().toISOString(),
      periodo,
      origem: opcoes.origem ?? null,
      total: relatorio.total,
      porEtapa: relatorio.porEtapa,
      porModelo: relatorio.porModelo,
      porProvedor: relatorio.porProvedor,
      execucoes: relatorio.execucoes.slice(0, opcoes.execucoes),
    }, null, 2)
  }
  linhas.push("Uso de tokens de IA")
  if (periodo.desde || periodo.ate) {
    linhas.push(`Período: ${periodo.desde ?? "início"} a ${periodo.ate ?? "hoje"}${opcoes.origem ? ` · origem: ${opcoes.origem}` : ""}`)
  } else if (opcoes.origem) {
    linhas.push(`Origem: ${opcoes.origem}`)
  }
  if (!relatorio.total.chamadas) {
    linhas.push("", "Nenhuma chamada de IA registrada no período.")
    return linhas.join("\n")
  }
  linhas.push(`Total: ${formatarTotaisUsoIA(relatorio.total)}`)
  linhas.push("", ...linhasGrupos("Por etapa", relatorio.porEtapa))
  linhas.push("", ...linhasGrupos("Por modelo", relatorio.porModelo))
  const execucoes = relatorio.execucoes.slice(0, opcoes.execucoes)
  if (execucoes.length) {
    linhas.push("", `Últimas execuções (${execucoes.length} de ${relatorio.execucoes.length}):`)
    for (const execucao of execucoes) linhas.push(`  ${formatarExecucao(execucao)}`)
  }
  return linhas.join("\n")
}

export async function executarRelatorioUsoIACli(argv: string[], deps: {
  listar?: typeof consultarUsoTokensIA
  escrever?: (texto: string) => void
  desconectar?: () => Promise<void>
} = {}): Promise<number> {
  const escrever = deps.escrever ?? ((texto) => console.info(texto))
  try {
    const opcoes = lerArgumentosDoRelatorioUsoIA(argv)
    if (opcoes.ajuda) {
      escrever(AJUDA)
      return 0
    }
    const desde = opcoes.desde ? dataUtc(opcoes.desde, "--desde", false) : undefined
    const ate = opcoes.ate ? dataUtc(opcoes.ate, "--ate", true) : undefined
    if (desde && ate && desde > ate) throw new Error("A data inicial não pode ser posterior à final.")
    const listar = deps.listar ?? consultarUsoTokensIA
    const relatorio = await listar({
      ...(desde ? { desde } : {}),
      ...(ate ? { ate } : {}),
      ...(opcoes.origem ? { origem: opcoes.origem } : {}),
    })
    escrever(montarRelatorio(relatorio, opcoes, {
      ...(opcoes.desde ? { desde: opcoes.desde } : {}),
      ...(opcoes.ate ? { ate: opcoes.ate } : {}),
    }))
    return 0
  } catch (erro) {
    escrever(erro instanceof Error ? erro.message : "Falha ao consultar o uso de IA.")
    return 1
  } finally {
    const desconectar = deps.desconectar ?? (async () => {
      const { prisma } = await import("@/lib/prisma")
      await prisma.$disconnect()
    })
    await desconectar()
  }
}
