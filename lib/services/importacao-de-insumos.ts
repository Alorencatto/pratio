import { createHash } from "node:crypto"
import Decimal from "decimal.js"
import type { Prisma } from "@/lib/generated/prisma/client"
import { unidadeBaseDe } from "@/lib/domain/conversao-unidades"
import { lerCsv } from "@/lib/domain/csv-de-insumos"
import { variacaoDePreco } from "@/lib/domain/variacao-de-preco"
import { conflito, ErroDeNegocio } from "@/lib/http/erros"
import { esquemaInsumo } from "@/lib/schemas/insumo"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { recalcularCascata } from "./cascata"

function decimal(valor: string, casas: number) {
  const normalizado = valor.includes(",") && /^\d{1,3}(\.\d{3})+,\d+$/.test(valor)
    ? valor.replaceAll(".", "").replace(",", ".") : valor.replace(",", ".")
  if (!/^\d+(\.\d+)?$/.test(normalizado) || (normalizado.split(".")[1]?.length ?? 0) > casas) return NaN
  return new Decimal(normalizado).toNumber()
}

export async function importarInsumos(tenantId: string, userId: string, csv: string, confirmacao?: string) {
  let registros
  try { registros = lerCsv(csv) }
  catch (erro) { throw new ErroDeNegocio(422, "CSV_INVALIDO", (erro as Error).message) }
  const [cabecalho, ...linhas] = registros
  const obrigatorios = ["nome", "tipo", "unidade", "quantidade", "preco"]
  const colunas = cabecalho?.campos ?? []
  const permitidos = [...obrigatorios, "fator_correcao", "fator_coccao", "id", "acao"]
  if (obrigatorios.some((campo) => !colunas.includes(campo)) || colunas.some((campo) => !permitidos.includes(campo)) || new Set(colunas).size !== colunas.length || !linhas.length || linhas.length > 500) {
    throw new ErroDeNegocio(422, "CSV_INVALIDO", "Use o cabeçalho do modelo e inclua de 1 a 500 linhas.")
  }

  return prismaDoTenant(tenantId).$transaction(async (tx) => {
    const insumos = await tx.insumo.findMany({ select: {
      id: true, nome: true, ativo: true, unidadeBase: true, updatedAt: true,
      embalagemQtde: true, embalagemPrecoCentavos: true, custoPorUnidadeBaseCentavos: true,
      fatorCorrecao: true, fatorCoccao: true, tipo: true,
    } })
    const porId = new Map(insumos.map((item) => [item.id, item]))
    const chave = (nome: string) => nome.trim().toLowerCase()
    const nomesExistentes = new Map(insumos.map((item) => [chave(item.nome), item.id]))
    const nomes = new Set<string>()
    const ids = new Set<string>()
    const preparadas = linhas.map(({ linha, campos }) => {
      const valores = Object.fromEntries(colunas.map((campo, i) => [campo, campos[i] ?? ""]))
      const { nome, id } = valores
      const acao = valores.acao || "criar"
      const erros: string[] = []
      const atual = id ? porId.get(id) : undefined
      if (campos.length !== colunas.length) erros.push("Número de colunas diferente do cabeçalho.")
      if (acao === "ignorar") return { linha, nome, acao, erros }
      if (acao !== "criar" && acao !== "atualizar") erros.push("Ação inválida. Use criar, atualizar ou ignorar.")
      if (acao === "atualizar" && !atual?.ativo) erros.push("Informe o ID de um insumo ativo deste negócio.")
      if (acao === "criar" && id) erros.push("Deixe o ID vazio para criar.")
      if (nomes.has(chave(nome)) || (id && ids.has(id))) erros.push("Insumo repetido no arquivo.")
      const donoDoNome = nomesExistentes.get(chave(nome))
      if (donoDoNome && donoDoNome !== atual?.id) erros.push("Nome já cadastrado. Informe o ID para atualizar ou marque a linha para ignorar.")
      nomes.add(chave(nome))
      if (id) ids.add(id)
      const preco = decimal(valores.preco, 2)
      const validacao = esquemaInsumo.safeParse({
        nome, tipo: valores.tipo.toUpperCase(), categoriaId: null, unidadeEntrada: valores.unidade.toUpperCase(),
        embalagemQuantidade: decimal(valores.quantidade, 3),
        embalagemPrecoCentavos: Number.isFinite(preco) ? new Decimal(preco).times(100).toNumber() : NaN,
        fatorCorrecao: valores.fator_correcao ? decimal(valores.fator_correcao, 3) : atual?.fatorCorrecao.toNumber() ?? 1,
        fatorCoccao: valores.fator_coccao ? decimal(valores.fator_coccao, 3) : atual?.fatorCoccao.toNumber() ?? 1,
        ativo: true,
      })
      if (!validacao.success) {
        erros.push(...validacao.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`))
        return { linha, nome, acao, erros }
      }
      const dados = validacao.data
      const unidadeBase = unidadeBaseDe(dados.unidadeEntrada)
      const quantidade = new Decimal(dados.embalagemQuantidade).times(["KG", "L"].includes(dados.unidadeEntrada) ? 1000 : 1)
      const custo = new Decimal(dados.embalagemPrecoCentavos).div(quantidade)
      if (quantidade.gt("999999999.999") || custo.toDecimalPlaces(6).gte(100_000_000)) erros.push("Quantidade ou custo por unidade acima do limite.")
      if (atual && atual.unidadeBase !== unidadeBase) erros.push("A unidade base do insumo existente deve ser preservada.")
      return { linha, nome, acao, erros, atual, dados: {
        nome: dados.nome, tipo: dados.tipo, unidadeBase, embalagemQtde: quantidade.toFixed(3),
        embalagemPrecoCentavos: dados.embalagemPrecoCentavos, custoPorUnidadeBaseCentavos: custo.toFixed(6),
        fatorCorrecao: dados.fatorCorrecao.toFixed(3), fatorCoccao: dados.fatorCoccao.toFixed(3),
      } }
    })
    const previa = preparadas.map(({ linha, nome, acao, erros, dados, atual }) => ({
      linha, nome, acao, erros, quantidade: dados?.embalagemQtde, unidade: dados?.unidadeBase, preco: dados?.embalagemPrecoCentavos,
      id: atual?.id,
    }))
    const revisao = createHash("sha256").update(JSON.stringify([tenantId, csv, preparadas])).digest("hex")
    const valida = previa.every((item) => !item.erros.length)
    if (!confirmacao) return { previa, revisao: valida ? revisao : null }
    if (!valida || confirmacao !== revisao) throw conflito("CSV_PREVIA_DESATUALIZADA", "O arquivo ou os insumos mudaram. Gere uma nova prévia.")

    const alterados: string[] = []
    const alertas: { nome: string; percentual: number }[] = []
    let criados = 0
    let atualizados = 0
    for (const { atual, dados } of preparadas) {
      if (!dados) continue
      const precoMudou = !atual || atual.embalagemPrecoCentavos !== dados.embalagemPrecoCentavos || !atual.embalagemQtde.eq(dados.embalagemQtde)
      const id = atual?.id ?? (await tx.insumo.create({ data: { tenantId, ...dados }, select: { id: true } })).id
      if (atual) {
        const resultado = await tx.insumo.updateMany({ where: { id, updatedAt: atual.updatedAt }, data: dados })
        if (!resultado.count) throw conflito("CSV_PREVIA_DESATUALIZADA", "Gere uma nova prévia antes de importar.")
        if (precoMudou || !atual.fatorCorrecao.eq(dados.fatorCorrecao) || atual.tipo !== dados.tipo) alterados.push(id)
        const variacao = variacaoDePreco(atual.custoPorUnidadeBaseCentavos.toString(), dados.custoPorUnidadeBaseCentavos)
        if (variacao?.alerta) alertas.push({ nome: dados.nome, percentual: variacao.percentual })
        atualizados++
      } else criados++
      if (precoMudou) {
        await tx.insumoPrecoHistorico.create({ data: {
          tenantId, insumoId: id, origem: "IMPORTACAO", unidadeBase: dados.unidadeBase, embalagemQtde: dados.embalagemQtde,
          embalagemPrecoCentavos: dados.embalagemPrecoCentavos, custoPorUnidadeBaseCentavos: dados.custoPorUnidadeBaseCentavos,
        } })
      }
      await tx.auditLog.create({ data: { tenantId, userId, entidade: "Insumo", entidadeId: id, acao: "IMPORTAR_CSV", depois: dados } })
    }
    const produtosImpactados = alterados.length ? await recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, alterados) : []
    return { criados, atualizados, ignorados: linhas.length - criados - atualizados, alertas, produtosImpactados }
  }, { timeout: 30_000, isolationLevel: "Serializable" }).catch((erro: unknown) => {
    if (typeof erro === "object" && erro && "code" in erro && ["P2002", "P2034"].includes(String(erro.code))) {
      throw conflito("CSV_PREVIA_DESATUALIZADA", "Os insumos mudaram durante a importação. Gere uma nova prévia.")
    }
    throw erro
  })
}
