import { readFile, writeFile } from "node:fs/promises"

import { analisarPrecosMercado, type OfertaParaAnalise } from "@/lib/domain/analise-precos-mercado"
import { alimentosDaListaTexto, textoCorrespondeAosAlimentos, unirAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { formatarTotaisUsoIA, type RegistroUsoTokensIA } from "@/lib/domain/uso-tokens-ia"
import { ambienteIaGateway, exigirChaveIaGateway } from "@/lib/integrations/mercados/ia-mercado"
import type { VariaveisAmbienteIA } from "@/lib/integrations/mercados/openrouter-free"
import { analisarRequisicaoCliComIA, posProcessarOfertasCliComIA } from "@/lib/integrations/mercados/pipeline-ia-cli"
import { prisma } from "@/lib/prisma"

import { criarMedidorUsoIA } from "./uso-tokens-ia"

const AJUDA = `Analisa preços já coletados no catálogo global, sem executar nova coleta.
Uso:
  pnpm analisar:mercados "Peito de Frango" [--ia|--gateway] [--saida relatorio.md]
  pnpm analisar:mercados --lista alimentos.txt --gateway [--saida relatorio.md]
--lista lê um alimento por linha e analisa cada item do catálogo.
--ia usa OpenRouter gratuito para interpretar e filtrar a busca, com fallback determinístico.
--gateway usa o Vercel AI Gateway e os créditos da conta, com o mesmo fallback.
--saida grava o relatório Markdown; sem ela, imprime no terminal.
Ao final, imprime tokens e custo da execução.`

const moeda = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
const seguro = (texto: string) => texto.replace(/[\r\n|]/g, " ")

type OpcoesAnaliseCli = {
  ajuda: boolean
  ia: boolean
  gateway: boolean
  saida?: string
  lista?: string
  termos: string[]
}

type DependenciasAnaliseCli = {
  listar?: () => Promise<OfertaParaAnalise[]>
  analisar?: typeof analisarRequisicaoCliComIA
  filtrar?: typeof posProcessarOfertasCliComIA
  escrever?: (texto: string) => void
  salvar?: (caminho: string, texto: string) => Promise<void>
  lerLista?: (caminho: string) => Promise<string>
  desconectar?: () => Promise<void>
  registrarUso?: (registro: RegistroUsoTokensIA) => Promise<void> | void
  execucaoId?: string
  env?: VariaveisAmbienteIA
}

/** Lê flags, lista e termos da análise de preços. */
export function lerArgumentosDaAnaliseCli(argv: string[]): OpcoesAnaliseCli {
  let ia = false
  let gateway = false
  let ajuda = false
  let saida: string | undefined
  let lista: string | undefined
  const termos: string[] = []
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === "--ajuda" || arg === "-h") { ajuda = true; continue }
    if (arg === "--ia") { ia = true; continue }
    if (arg === "--gateway") { ia = true; gateway = true; continue }
    if (arg === "--saida" || arg === "--lista") {
      const valor = argv[++i]
      if (!valor || valor.startsWith("-")) {
        throw new Error(arg === "--saida" ? "Informe o arquivo após --saida." : "Informe o arquivo após --lista.")
      }
      if (arg === "--saida") saida = valor
      else lista = valor
      continue
    }
    if (arg.startsWith("-")) throw new Error(`Opção desconhecida: ${arg}`)
    termos.push(arg)
  }
  return { ajuda, ia, gateway, saida, lista, termos }
}

function unidadeDoGrupo(unidade: string): string {
  return unidade === "G" ? "kg" : unidade === "ML" ? "L" : "un"
}

function fatorDoGrupo(unidade: string): number {
  return unidade === "UN" ? 1 : 1000
}

function linhasDoResumoLista(
  itens: { termo: string; busca: string; ofertas: OfertaParaAnalise[] }[],
): string[] {
  const linhas = [
    "## Resumo",
    "",
    "| Item | Tipo | Sugestão | Mercado | Preço |",
    "| --- | --- | --- | --- | ---: |",
  ]
  for (const item of itens) {
    const resultado = analisarPrecosMercado(item.busca, item.ofertas)
    if (!resultado.grupos.length) {
      linhas.push(`| ${seguro(item.termo)} | — | nenhuma oferta comparável | — | — |`)
      continue
    }
    for (const grupo of resultado.grupos) {
      const melhor = grupo.ofertas[0]!
      const fator = fatorDoGrupo(grupo.unidade)
      const unidade = unidadeDoGrupo(grupo.unidade)
      linhas.push(`| ${seguro(item.termo)} | ${seguro(grupo.tipo)}/${unidade} | ${seguro(melhor.nome)} | ${seguro(melhor.mercado)} | ${moeda(melhor.precoBase * fator)}/${unidade} |`)
    }
  }
  return linhas
}

function linhasDoItem(
  termo: string,
  busca: string,
  ofertas: OfertaParaAnalise[],
  avisos: string[],
  tituloNivel: 1 | 2,
): string[] {
  const resultado = analisarPrecosMercado(busca, ofertas)
  const prefixo = tituloNivel === 1 ? "#" : "##"
  const secao = tituloNivel === 1 ? "##" : "###"
  const linhas = [
    `${prefixo} Análise de preços: ${seguro(termo)}`,
    "",
    `Gerado em: ${new Date().toISOString()} · busca: ${seguro(busca)} · fonte: catálogo coletado`,
    "",
    "Preços observados podem estar desatualizados; confirme produto, disponibilidade e condições na loja. A correspondência é uma sugestão: confira corte, preparo e equivalência entre produtos antes de comprar.",
    ...avisos.map((a) => `\nAviso: ${seguro(a)}`),
  ]
  if (!resultado.grupos.length) linhas.push("", "Nenhuma oferta comparável encontrada.")
  for (const grupo of resultado.grupos) {
    const fator = fatorDoGrupo(grupo.unidade)
    const unidade = unidadeDoGrupo(grupo.unidade)
    linhas.push(
      "",
      `${secao} ${grupo.tipo} — por ${unidade}`,
      "",
      `Sugestão: ${seguro(grupo.ofertas[0]!.nome)} em ${seguro(grupo.ofertas[0]!.mercado)} (${moeda(grupo.ofertas[0]!.precoBase * fator)}/${unidade}).`,
      "",
      "| Produto | Mercado | Preço | Preço por unidade | Coletado em (UTC) | Link |",
      "| --- | --- | ---: | ---: | --- | --- |",
    )
    for (const o of grupo.ofertas) {
      linhas.push(`| ${seguro(o.nome)} | ${seguro(o.mercado)} | ${moeda(o.precoCentavos)} | ${moeda(o.precoBase * fator)}/${unidade} | ${o.coletadoEm.toISOString()} | ${seguro(o.url)} |`)
    }
  }
  if (resultado.naoComparaveis.length) {
    linhas.push("", `${secao} Sem tamanho comparável`, "", "Estas ofertas não participam da sugestão:")
    for (const o of resultado.naoComparaveis) {
      linhas.push(`- ${seguro(o.nome)} — ${seguro(o.mercado)} — ${moeda(o.precoCentavos)} — ${o.coletadoEm.toISOString()} — ${seguro(o.url)}`)
    }
  }
  return linhas
}

async function ofertasDoCatalogo(): Promise<OfertaParaAnalise[]> {
  const produtos = await prisma.produtoMercado.findMany({
    where: { precoCentavos: { not: null }, coletadoEm: { not: null } },
    select: { id: true, nome: true, url: true, precoCentavos: true, coletadoEm: true, tamanhoTexto: true, fonte: { select: { nome: true } } },
  })
  return produtos.flatMap((p) => p.precoCentavos === null || !p.coletadoEm ? [] : [{ ...p, precoCentavos: p.precoCentavos, coletadoEm: p.coletadoEm, mercado: p.fonte.nome }])
}

export async function executarAnalisePrecosCli(argv: string[], deps: DependenciasAnaliseCli = {}): Promise<number> {
  const escrever = deps.escrever ?? ((texto: string) => console.info(texto))
  const medidor = criarMedidorUsoIA({
    origem: "CLI_ANALISE",
    ...(deps.execucaoId ? { execucaoId: deps.execucaoId } : {}),
    ...(deps.registrarUso ? { registrar: deps.registrarUso } : {}),
  })
  try {
    const opcoes = lerArgumentosDaAnaliseCli(argv)
    if (opcoes.ajuda) { escrever(AJUDA); return 0 }
    let daLista: string[] = []
    if (opcoes.lista) {
      try {
        daLista = alimentosDaListaTexto(await (deps.lerLista ?? ((caminho) => readFile(caminho, "utf8")))(opcoes.lista))
      } catch {
        throw new Error(`Não foi possível ler a lista em ${opcoes.lista}.`)
      }
    }
    const itens = unirAlimentos(opcoes.termos.join(" ") ? [opcoes.termos.join(" ")] : [], daLista)
    if (opcoes.lista && !daLista.length && !opcoes.termos.length) throw new Error("A lista não tem nenhum alimento.")
    if (!itens.length) throw new Error("Informe o produto para análise. Use --ajuda.")
    const envIA = opcoes.gateway ? ambienteIaGateway(deps.env ?? process.env) : undefined
    if (envIA) exigirChaveIaGateway(envIA)

    const catalogo = await (deps.listar ?? ofertasDoCatalogo)()
    const linhas: string[] = itens.length > 1
      ? [`# Análise de preços da lista`, "", `Itens: ${itens.map(seguro).join(", ")}`, ""]
      : []
    const analisados: { termo: string; busca: string; ofertas: OfertaParaAnalise[]; avisos: string[] }[] = []

    for (const termo of itens) {
      let ofertas = catalogo
      const avisos: string[] = []
      let busca = termo
      if (opcoes.ia) {
        const depsIA = { aoUsar: medidor.aoUsar, ...(envIA ? { env: envIA } : {}) }
        const plano = await (deps.analisar ?? analisarRequisicaoCliComIA)([termo], depsIA)
        if (plano.aviso) avisos.push(`Pré-análise indisponível: ${plano.aviso}`)
        if (plano.alimentos.length === 1) busca = plano.alimentos[0]!
        else avisos.push("A IA identificou vários alimentos; a busca original foi mantida.")
        const candidatos = ofertas.filter((o) => textoCorrespondeAosAlimentos(o.nome, [busca]))
        const resultado = await (deps.filtrar ?? posProcessarOfertasCliComIA)(
          plano,
          candidatos.map((o) => ({
            codigoExterno: o.id,
            nome: o.nome,
            url: o.url,
            precoCentavos: o.precoCentavos,
            ...(o.tamanhoTexto ? { tamanhoPagina: o.tamanhoTexto } : {}),
          })),
          depsIA,
        )
        const ids = new Set(resultado.ofertas.map((o) => o.codigoExterno))
        ofertas = candidatos.filter((o) => ids.has(o.id))
        if (resultado.aviso) avisos.push(`Filtro IA indisponível: ${resultado.aviso}`)
        avisos.push(`Pré-análise: ${plano.origem}; filtro: ${resultado.origem}.`)
      }
      analisados.push({ termo, busca, ofertas, avisos })
    }

    if (itens.length > 1) linhas.push(...linhasDoResumoLista(analisados), "")
    for (const item of analisados) {
      if (linhas.length) linhas.push("")
      linhas.push(...linhasDoItem(item.termo, item.busca, item.ofertas, item.avisos, itens.length > 1 ? 2 : 1))
    }

    if (medidor.registros.length > 0) {
      const resumo = medidor.resumir()
      linhas.push(
        "",
        "## Uso de IA",
        "",
        `Execução: ${medidor.execucaoId}`,
        `Total: ${formatarTotaisUsoIA(resumo.total)}`,
        ...resumo.porEtapa.map((grupo) => `- ${seguro(grupo.chave)}: ${formatarTotaisUsoIA(grupo)}`),
      )
    }
    const relatorio = `${linhas.join("\n")}\n`
    if (opcoes.saida) {
      await (deps.salvar ?? writeFile)(opcoes.saida, relatorio)
      escrever(`Relatório salvo em ${opcoes.saida}`)
      if (medidor.registros.length > 0) {
        escrever(`Uso de IA (execução ${medidor.execucaoId}): ${formatarTotaisUsoIA(medidor.resumir().total)}`)
      }
    } else {
      escrever(relatorio)
    }
    return 0
  } catch (erro) {
    escrever(erro instanceof Error ? erro.message : "Falha na análise de preços.")
    return 1
  } finally {
    await (deps.desconectar ?? (() => prisma.$disconnect()))()
  }
}
