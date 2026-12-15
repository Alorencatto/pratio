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
  const visiveis = filtro === "todos" ? lotes : lotes.filter((lote) => lote.alerta === filtro)

  async function confirmarPerda() {
    if (!perda || ocupado) return
    setOcupado(true)
    setErro("")
    const rota = perda.produtoId ? "/api/v1/estoque/produtos/movimentacoes" : "/api/v1/estoque/movimentacoes"
    try {
      await postar(rota, {
        ...(perda.produtoId ? { produtoId: perda.produtoId } : { insumoId: perda.insumoId }),
        loteId: perda.id,
        tipo: "PERDA",
        quantidade: perda.quantidade,
        motivo: "Lote vencido",
        motivoPadrao: "VENCIDO",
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
                          <Button label="Etiqueta com marca" variant="primary" href={etiqueta} />
                          <Button label="Etiqueta P&B" variant="secondary" href={`${etiqueta}&formato=pb`} />
                          <Button label="Etiqueta térmica" variant="ghost" href={`${etiqueta}&formato=termica`} />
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
