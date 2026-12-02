import type { ErroDeCampo } from "@/components/comuns/erros-de-campo"

import type { ItemDaReceita } from "./custo-da-receita"

/** Validação no envio, espelhando `esquemaReceita`, com texto que diz como corrigir (ADR 0038). */
export function validarReceita(
  dados: { nome: string; rendimentoQtde: number; perdaPercent: number; itens: ItemDaReceita[]; descricao?: string; modoPreparo?: string },
  nomeDoItem: (item: ItemDaReceita) => string,
): ErroDeCampo[] {
  const erros: ErroDeCampo[] = []
  const nome = dados.nome.trim()
  if (nome.length < 2) erros.push({ campo: "nome", mensagem: "Informe o nome da receita, com pelo menos 2 letras." })
  else if (nome.length > 80) erros.push({ campo: "nome", mensagem: "Encurte o nome da receita para até 80 caracteres." })
  if (!(dados.rendimentoQtde > 0)) erros.push({ campo: "rendimentoQtde", mensagem: "Informe quanto a receita rende, maior que zero." })
  if (!(dados.perdaPercent >= 0 && dados.perdaPercent <= 99.99))
    erros.push({ campo: "perdaPercent", mensagem: "Use uma perda entre 0% e 99,99%." })
  if (!dados.itens.length) erros.push({ campo: "itens", mensagem: "Adicione pelo menos um insumo ou sub-receita." })
  if (dados.itens.length > 60) erros.push({ campo: "itens", mensagem: "Deixe no máximo 60 itens na receita." })
  dados.itens.forEach((item, i) => {
    if (!(item.quantidade > 0))
      erros.push({ campo: `itens.${i}.quantidade`, mensagem: `Informe uma quantidade maior que zero para ${nomeDoItem(item)}.` })
  })
  if ((dados.descricao ?? "").length > 500) erros.push({ campo: "descricao", mensagem: "Encurte a descrição para até 500 caracteres." })
  if ((dados.modoPreparo ?? "").length > 5000) erros.push({ campo: "modoPreparo", mensagem: "Encurte o modo de preparo para até 5.000 caracteres." })
  return erros
}

/** Texto em pt-BR para os campos do 422 do servidor. */
export function traduzirCampoDaReceita(campo: string): string | undefined {
  const fixos: Record<string, string> = {
    nome: "Informe o nome da receita, com 2 a 80 letras.",
    descricao: "Encurte a descrição para até 500 caracteres.",
    modoPreparo: "Encurte o modo de preparo para até 5.000 caracteres.",
    rendimentoQtde: "Informe o rendimento maior que zero, com até 3 casas decimais.",
    rendimentoUnidade: "Escolha a unidade do rendimento.",
    perdaPercent: "Use uma perda entre 0% e 99,99%.",
    tempoPreparoMin: "Informe o tempo de preparo em minutos inteiros, a partir de 0.",
    validadeDias: "Informe a validade em dias inteiros, a partir de 0.",
    itens: "Deixe entre 1 e 60 itens na receita.",
  }
  if (fixos[campo]) return fixos[campo]
  if (/^itens\.\d+\.quantidade$/.test(campo)) return "Informe uma quantidade maior que zero, com até 3 casas decimais, neste item."
  if (/^itens\.\d+/.test(campo)) return "Revise este item: escolha um insumo ou uma sub-receita e uma unidade compatível."
  return undefined
}
