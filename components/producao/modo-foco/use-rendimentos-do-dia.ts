"use client"

import { useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import type { RendimentoEsperadoDaReceita } from "@/lib/domain/rendimento-real"
import { postar } from "@/lib/http/cliente"

import { mensagemDeFalha } from "./utilitarios-tela-modo-foco"
import type { ItemDoModoFoco } from "./tipos"

/** Estado e gravação do rendimento real no modo foco (#204). */
export function useRendimentosDoDia({
  data,
  ordemId,
  esperados,
  itens,
  aoFalhar,
}: {
  data: ISODateString
  ordemId: string | null
  esperados: RendimentoEsperadoDaReceita[]
  itens: ItemDoModoFoco[]
  aoFalhar: (mensagem: string | null) => void
}) {
  const [valores, setValores] = useState<Record<string, number | null>>({})
  const [salvando, setSalvando] = useState(false)

  function alterar(receitaId: string, valor: number | null) {
    setValores((atuais) => ({ ...atuais, [receitaId]: valor }))
  }

  async function registrar() {
    const preenchidos = esperados.flatMap((esperado) => {
      const qtdeReal = valores[esperado.receitaId]
      return typeof qtdeReal === "number" && qtdeReal > 0 ? [{ receitaId: esperado.receitaId, qtdeReal }] : []
    })
    if (preenchidos.length === 0) return
    setSalvando(true)
    aoFalhar(null)
    try {
      await postar("/api/v1/producao/rendimentos", {
        data,
        ...(ordemId ? { ordemProducaoId: ordemId } : {}),
        producao: itens.map((item) => ({
          produtoId: item.produtoId,
          quantidade: item.quantidadeProduzida > 0 ? item.quantidadeProduzida : item.quantidadePlanejada,
        })),
        itens: preenchidos,
      })
    } catch (falha) {
      aoFalhar(mensagemDeFalha(falha, "Não foi possível registrar o rendimento. Tente de novo."))
      throw falha
    } finally {
      setSalvando(false)
    }
  }

  const temValor = Object.values(valores).some((valor) => typeof valor === "number" && valor > 0)

  return { valores, salvando, alterar, registrar, temValor }
}
