"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { errosDaApi, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { atualizar, postar } from "@/lib/http/cliente"

import type { ItemDaReceita } from "./custo-da-receita"
import { traduzirCampoDaReceita, validarReceita } from "./validacao-receita"

export interface ReceitaPersistivel {
  nome: string
  descricao?: string
  modoPreparo?: string
  rendimentoQtde: number
  rendimentoUnidade: string
  perdaPercent: number
  tempoPreparoMin?: number | null
  validadeDias?: number | null
  ativo: boolean
  itens: ItemDaReceita[]
}

function assinaturaDosCalculos(form: ReceitaPersistivel) {
  return JSON.stringify({
    itens: form.itens,
    rendimentoQtde: form.rendimentoQtde,
    rendimentoUnidade: form.rendimentoUnidade,
    perdaPercent: form.perdaPercent,
  })
}

/** Persiste a receita na etapa de itens e atualiza custo/nutrição sem sair da tela. */
export function usePersistenciaDaReceita({
  id,
  form,
  nomeDoItem,
}: {
  id?: string
  form: ReceitaPersistivel
  nomeDoItem: (item: ItemDaReceita) => string
}) {
  const router = useRouter()
  const [salvandoEtapa, setSalvandoEtapa] = useState(false)
  const [statusEtapa, setStatusEtapa] = useState("")
  const [erros, setErros] = useState<ErroDeCampo[]>([])
  const [geral, setGeral] = useState("")
  const [ultimaSalva, setUltimaSalva] = useState(() => (id ? assinaturaDosCalculos(form) : ""))
  const assinatura = assinaturaDosCalculos(form)
  const pendente = Boolean(id) && assinatura !== ultimaSalva

  async function persistir(opcoes: { permanecer: boolean; silencioso?: boolean; etapaSeguinte?: string }) {
    const locais = validarReceita(form, nomeDoItem)
    setGeral("")
    if (locais.length) {
      if (!opcoes.silencioso) setErros(locais)
      setStatusEtapa(opcoes.silencioso ? "Aguardando itens e rendimento válidos para salvar…" : "Corrija os campos apontados antes de salvar.")
      return null
    }
    setErros([])
    setSalvandoEtapa(true)
    setStatusEtapa(opcoes.permanecer ? "Salvando itens e atualizando cálculos…" : "Salvando…")
    try {
      let receitaId = id
      if (id) await atualizar(`/api/v1/receitas/${id}`, form)
      else {
        const criada = await postar<{ id: string }>("/api/v1/receitas", form)
        receitaId = criada.id
      }
      const salva = assinaturaDosCalculos(form)
      setUltimaSalva(salva)
      if (opcoes.permanecer) {
        const avancar = Boolean(opcoes.etapaSeguinte) && !opcoes.silencioso
        setStatusEtapa(avancar ? "Itens salvos. Seguindo para a próxima etapa…" : "Itens salvos. Custo e nutrição atualizados.")
        if (!id && receitaId) {
          const destino = opcoes.etapaSeguinte
            ? `/receitas/${receitaId}?etapa=${opcoes.etapaSeguinte}`
            : `/receitas/${receitaId}`
          router.replace(destino)
        } else router.refresh()
      } else {
        router.push("/receitas")
        router.refresh()
      }
      return receitaId ?? null
    } catch (e) {
      const r = errosDaApi(e, traduzirCampoDaReceita, { UNIDADE_INCOMPATIVEL: "itens", SUBRECEITA_INVALIDA: "itens", CICLO_DE_RECEITA: "itens" })
      setErros(r.erros)
      setGeral(r.geral)
      setStatusEtapa(r.geral || "Não foi possível salvar os itens.")
      return null
    } finally {
      setSalvandoEtapa(false)
    }
  }

  useEffect(() => {
    if (!id || !pendente || salvandoEtapa) return
    const timer = setTimeout(() => {
      void persistir({ permanecer: true, silencioso: true })
    }, 900)
    return () => clearTimeout(timer)
    // Só reagimos à assinatura dos cálculos; persistir lê o form atual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinatura, id, pendente])

  return { salvandoEtapa, statusEtapa, erros, geral, setErros, setGeral, pendente, persistir }
}
