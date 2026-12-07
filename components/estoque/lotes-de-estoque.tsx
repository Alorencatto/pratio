"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@astryxdesign/core/Button"
import { List, ListItem } from "@astryxdesign/core/List"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { BannerDeErro } from "@/components/auth/erro-do-formulario"
import { buscarPdfDeEtiquetas, salvarPdfDeEtiquetas } from "@/lib/http/baixar-etiquetas"
import { postar } from "@/lib/http/cliente"
import type { listarLotesDeEstoque } from "@/lib/services/consulta-de-lotes"

type Lote = Awaited<ReturnType<typeof listarLotesDeEstoque>>[number]
type Filtro = "todos" | "vencidos" | "vencendo"
const OPCOES: { valor: Filtro; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "vencidos", rotulo: "Vencidos" },
  { valor: "vencendo", rotulo: "Vencem em até 7 dias" },
]

export function LotesDeEstoque({ lotes, doItem, podeImprimir, podeRegistrarPerda, aoRegistrarPerda }: {
  lotes: Lote[]
  doItem?: boolean
  podeImprimir?: boolean
  podeRegistrarPerda?: boolean
  aoRegistrarPerda?: () => void
}) {
  const router = useRouter()
  const [filtro, setFiltro] = useState<Filtro>("todos")
  const [perda, setPerda] = useState<Lote>()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const [avisoLogo, setAvisoLogo] = useState(false)
  const [baixando, setBaixando] = useState<string>()
  const visiveis = filtro === "todos" ? lotes : lotes.filter((lote) => lote.alerta === filtro)

  async function baixarEtiqueta(lote: Lote, url: string) {
    if (baixando) return
    setBaixando(url)
    setErro("")
    setAvisoLogo(false)
    try {
      const pdf = await buscarPdfDeEtiquetas(url)
      setAvisoLogo(pdf.avisoLogo)
      salvarPdfDeEtiquetas(pdf.arquivo, `etiqueta-${lote.id}.pdf`)
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível gerar a etiqueta. Tente de novo.")
    } finally {
      setBaixando(undefined)
    }
  }

  async function confirmarPerda() {
    if (!perda || ocupado) return
    setOcupado(true)
    setErro("")
    const rota = perda.produtoId ? "/api/v1/estoque/produtos/movimentacoes" : "/api/v1/estoque/movimentacoes"
    try {
      await postar(rota, {
        ...(perda.produtoId ? { produtoId: perda.produtoId } : { insumoId: perda.insumoId }),
        loteId: perda.id, tipo: "PERDA", quantidade: perda.quantidade, motivo: "Lote vencido",
      })
      setPerda(undefined)
      aoRegistrarPerda?.()
      router.refresh()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível registrar a perda.")
      setPerda(undefined)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={3}>
      <Heading level={2}>{doItem ? "Lotes do item" : "Alertas de validade"}</Heading>
      <HStack gap={2} wrap="wrap">
        {OPCOES.map(({ valor, rotulo }) => (
          <Button key={valor} label={rotulo} variant={filtro === valor ? "primary" : "secondary"} onClick={() => setFiltro(valor)} />
        ))}
      </HStack>
      <BannerDeErro mensagem={erro} />
      {avisoLogo ? <Text>Não foi possível ler o logo. A etiqueta usa o nome do negócio.</Text> : null}
      {visiveis.length === 0 ? <Text>Nenhum lote neste filtro.</Text> : (
        <List hasDividers edge="flush">
          {visiveis.map((lote) => {
            const etiqueta = `/api/v1/produtos/${lote.produtoId}/etiqueta-pdf?loteId=${encodeURIComponent(lote.id)}`
            const data = lote.validade?.split("-").reverse().join("/")
            const estado = lote.alerta === "vencidos" ? " · Vencido" : ""
            return (
              <ListItem key={lote.id}
                label={lote.nome}
                description={
                  <VStack gap={1}>
                    <Text type="supporting">{lote.codigo} · {lote.quantidade} {lote.unidade.toLowerCase()} · {data ? `Validade ${data}` : "Sem validade"}{estado}</Text>
                    <HStack gap={2} wrap="wrap">
                      {podeRegistrarPerda && lote.alerta === "vencidos" ? (
                        <Button label="Registrar perda" variant="secondary" onClick={() => setPerda(lote)} />
                      ) : null}
                      {podeImprimir && lote.produtoId && lote.ordemProducaoId && lote.validade ? (
                        <>
                          <Button label="Baixar etiqueta" variant="secondary" isLoading={baixando === etiqueta} isDisabled={Boolean(baixando) && baixando !== etiqueta}
                            onClick={() => baixarEtiqueta(lote, etiqueta)} />
                          <Button label="Etiqueta térmica" variant="secondary" isLoading={baixando === `${etiqueta}&formato=termica`}
                            isDisabled={Boolean(baixando) && baixando !== `${etiqueta}&formato=termica`}
                            onClick={() => baixarEtiqueta(lote, `${etiqueta}&formato=termica`)} />
                        </>
                      ) : null}
                    </HStack>
                  </VStack>
                } />
            )
          })}
        </List>
      )}
      <ConfirmacaoDestrutiva aberta={Boolean(perda)} aoFechar={() => setPerda(undefined)}
        titulo="Registrar perda do lote" descricao={`Retirar ${perda?.quantidade ?? ""} do lote ${perda?.codigo ?? ""}?`}
        rotuloAcao="Registrar perda" aoConfirmar={confirmarPerda} carregando={ocupado} />
    </VStack>
  )
}
