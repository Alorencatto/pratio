"use client"

import { Button } from "@astryxdesign/core/Button"
import { useToast } from "@astryxdesign/core/Toast"
import { useRouter } from "next/navigation"
import { createElement, useState } from "react"

import { errosDaApi, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { atualizar, postar } from "@/lib/http/cliente"

import type { ItemDeComposicao } from "./composicao"
import { traduzirCampoDoProduto, validarProduto } from "./validacao-produto"

export interface ProdutoPersistivel {
  nome: string
  descricao?: string
  tipo: string
  categoriaId: string | null
  clienteId?: string | null
  rotuloUnidadeVenda: string
  tempoPreparoMin?: number | null
  exigeValidade?: boolean
  validadeDias?: number | null
  margemAlvoPercent?: number
  precoVendaCentavos?: number
  ativo: boolean
  pesoLiquidoG?: number | null
  porcaoQuantidade?: number | null
  porcaoUnidade?: "G" | "ML" | "UN" | null
  porcoesPorEmbalagem?: number | null
  medidaCaseira?: string | null
  exibirNutricional?: boolean
  itens: ItemDeComposicao[]
}

/** Persiste o produto e, na criação, avança para a etapa pedida sem voltar à aba 1. */
export function usePersistenciaDoProduto({
  id,
  form,
  nomeDoItem,
  taxaPagamentoPercent,
  impostoPercent,
}: {
  id?: string
  form: ProdutoPersistivel
  nomeDoItem: (item: ItemDeComposicao) => string
  taxaPagamentoPercent?: number
  impostoPercent?: number
}) {
  const router = useRouter()
  const showToast = useToast()
  const [salvando, setSalvando] = useState(false)
  const [erros, setErros] = useState<ErroDeCampo[]>([])
  const [geral, setGeral] = useState("")

  async function persistir(opcoes: { permanecer: boolean; etapaSeguinte?: string }) {
    const locais = validarProduto({ ...form, taxaPagamentoPercent, impostoPercent }, nomeDoItem)
    setGeral("")
    setErros(locais)
    if (locais.length) return null
    setSalvando(true)
    try {
      const payload = {
        nome: form.nome,
        descricao: form.descricao,
        tipo: form.tipo,
        categoriaId: form.categoriaId,
        clienteId: form.clienteId ?? null,
        rotuloUnidadeVenda: form.rotuloUnidadeVenda,
        tempoPreparoMin: form.tempoPreparoMin,
        exigeValidade: form.exigeValidade,
        validadeDias: form.validadeDias,
        margemAlvoPercent: form.margemAlvoPercent,
        precoVendaCentavos: form.precoVendaCentavos,
        ativo: form.ativo,
        pesoLiquidoG: form.pesoLiquidoG,
        porcaoQuantidade: form.porcaoQuantidade,
        porcaoUnidade: form.porcaoUnidade,
        porcoesPorEmbalagem: form.porcoesPorEmbalagem,
        medidaCaseira: form.medidaCaseira,
        exibirNutricional: form.exibirNutricional,
        itens: form.itens,
      }
      let produtoId = id
      if (id) await atualizar(`/api/v1/produtos/${id}`, payload)
      else {
        const criado = await postar<{ id: string }>("/api/v1/produtos", payload)
        produtoId = criado.id
      }
      if (opcoes.permanecer) {
        showToast({ body: id ? "Produto salvo" : "Produto criado", uniqueID: "produto-salvo" })
        if (!id && produtoId) {
          const destino = opcoes.etapaSeguinte
            ? `/produtos/${produtoId}?etapa=${opcoes.etapaSeguinte}`
            : `/produtos/${produtoId}`
          router.replace(destino)
        } else if (opcoes.etapaSeguinte) {
          router.replace(`/produtos/${produtoId}?etapa=${opcoes.etapaSeguinte}`)
          router.refresh()
        } else router.refresh()
      } else {
        showToast({
          body: id ? `Produto “${form.nome.trim()}” atualizado` : `Produto “${form.nome.trim()}” criado`,
          endContent: produtoId
            ? createElement(Button, { label: "Ver", variant: "ghost", size: "sm", onClick: () => router.push(`/produtos/${produtoId}`) })
            : undefined,
          uniqueID: "produto-salvo",
        })
        router.push("/produtos")
        router.refresh()
      }
      return produtoId ?? null
    } catch (e) {
      const r = errosDaApi(e, traduzirCampoDoProduto, { NOME_EM_USO: "nome", PRODUTO_DUPLICADO: "nome" })
      setErros(r.erros)
      setGeral(r.geral)
      return null
    } finally {
      setSalvando(false)
    }
  }

  return { salvando, erros, geral, setErros, setGeral, persistir }
}
