import type { ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { validarMargemAlvo } from "@/lib/domain/preco"

import type { ItemDeComposicao } from "./composicao"

export interface DadosParaValidar {
  nome: string
  descricao?: string
  rotuloUnidadeVenda: string
  tempoPreparoMin?: number | null
  validadeDias?: number | null
  margemAlvoPercent?: number
  precoVendaCentavos?: number
  itens: ItemDeComposicao[]
  taxaPagamentoPercent?: number
  impostoPercent?: number
}

/**
 * Validação no envio, com o texto que diz como corrigir (GOV.UK, ADR 0038).
 * Espelha `esquemaProduto`: o servidor continua sendo a fonte; isto só evita a ida e volta.
 */
export function validarProduto(dados: DadosParaValidar, nomeDoItem: (item: ItemDeComposicao) => string): ErroDeCampo[] {
  const erros: ErroDeCampo[] = []
  const nome = dados.nome.trim()
  if (nome.length < 2) erros.push({ campo: "nome", mensagem: "Informe o nome do produto, com pelo menos 2 letras." })
  else if (nome.length > 80) erros.push({ campo: "nome", mensagem: "Encurte o nome do produto para até 80 caracteres." })
  if (dados.rotuloUnidadeVenda.trim().length > 30)
    erros.push({ campo: "rotuloUnidadeVenda", mensagem: "Encurte a unidade vendida para até 30 caracteres (ex.: un, fatia, pote 500 g)." })
  if (dados.itens.length === 0)
    erros.push({ campo: "itens", mensagem: "Adicione pelo menos um insumo ou receita à composição." })
  if (dados.itens.length > 40) erros.push({ campo: "itens", mensagem: "Deixe no máximo 40 itens na composição." })
  dados.itens.forEach((item, i) => {
    if (!(item.quantidade > 0))
      erros.push({ campo: `itens.${i}.quantidade`, mensagem: `Informe uma quantidade maior que zero para ${nomeDoItem(item)}.` })
  })
  if (dados.tempoPreparoMin !== undefined && dados.tempoPreparoMin !== null && dados.tempoPreparoMin < 0)
    erros.push({ campo: "tempoPreparoMin", mensagem: "O tempo de preparo não pode ser negativo." })
  if (dados.validadeDias !== undefined && dados.validadeDias !== null && dados.validadeDias < 0)
    erros.push({ campo: "validadeDias", mensagem: "A validade não pode ser negativa." })
  const margem = dados.margemAlvoPercent
  if (margem !== undefined) {
    const erroMargem = validarMargemAlvo(margem, dados.taxaPagamentoPercent ?? 0, dados.impostoPercent ?? 0)
    if (erroMargem) {
      erros.push({ campo: "margemAlvoPercent", mensagem: erroMargem })
    }
  }
  const preco = dados.precoVendaCentavos
  if (preco !== undefined && preco < 1)
    erros.push({ campo: "precoVendaCentavos", mensagem: preco < 0 ? "O preço praticado não pode ser negativo." : "Informe um preço praticado maior que zero." })
  if ((dados.descricao ?? "").length > 500)
    erros.push({ campo: "descricao", mensagem: "Encurte a descrição para até 500 caracteres." })
  return erros
}

/** Texto em pt-BR para o campo devolvido pelo 422 do servidor (o Zod do servidor responde em inglês). */
export function traduzirCampoDoProduto(campo: string): string | undefined {
  if (campo === "nome") return "Informe o nome do produto, com 2 a 80 letras."
  if (campo === "descricao") return "Encurte a descrição para até 500 caracteres."
  if (campo === "rotuloUnidadeVenda") return "Encurte a unidade vendida para até 30 caracteres."
  if (campo === "categoriaId") return "Escolha uma categoria da lista ou deixe em branco."
  if (campo === "tempoPreparoMin") return "Informe o tempo de preparo em minutos inteiros, a partir de 0."
  if (campo === "validadeDias") return "Informe a validade em dias inteiros, a partir de 0."
  if (campo === "margemAlvoPercent") return "A margem alvo precisa caber junto com a taxa e o imposto (soma menor que 100%)."
  if (campo === "precoVendaCentavos") return "Informe um preço praticado entre R$ 0,01 e R$ 100.000,00."
  if (campo === "itens") return "Deixe entre 1 e 40 itens na composição."
  if (/^itens\.\d+\.quantidade$/.test(campo)) return "Informe uma quantidade maior que zero neste item."
  if (/^itens\.\d+/.test(campo)) return "Revise este item da composição: escolha um insumo ou uma receita e a unidade."
  return undefined
}
