"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { consultar } from "@/lib/http/cliente"

type Item = {
  id: string
  acao: string
  entidade: string
  autor: string | null
  criadoEm: string
  antes: unknown
  depois: unknown
}

type Pagina = { itens: Item[]; proximoCursor: string | null }

const formatador = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" })

function resumo(antes: unknown, depois: unknown) {
  try {
    const a = antes && typeof antes === "object" ? JSON.stringify(antes) : ""
    const d = depois && typeof depois === "object" ? JSON.stringify(depois) : ""
    if (!a && !d) return ""
    if (a && d) return `${a} → ${d}`
    return a || d
  } catch {
    return ""
  }
}

export function TimelineDoNegocio({ tenantId, inicial }: { tenantId: string; inicial: Pagina }) {
  const [itens, setItens] = useState(inicial.itens)
  const [cursor, setCursor] = useState(inicial.proximoCursor)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState("")

  async function carregarMais() {
    if (!cursor) return
    setCarregando(true)
    setErro("")
    try {
      const params = new URLSearchParams({ limite: "30", cursor })
      const pagina = await consultar<Pagina>(`/api/v1/plataforma/negocios/${tenantId}/auditoria?${params}`)
      setItens((atual) => [...atual, ...pagina.itens])
      setCursor(pagina.proximoCursor)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a auditoria.")
    } finally {
      setCarregando(false)
    }
  }

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Heading level={2}>Timeline de auditoria</Heading>
        {erro ? <Text color="secondary">{erro}</Text> : null}
        {itens.length === 0 ? <Text color="secondary">Nenhum evento registrado.</Text> : null}
        {itens.map((item) => (
          <VStack key={item.id} gap={1}>
            <Text weight="medium">{item.acao} · {item.entidade}</Text>
            <Text color="secondary" type="supporting">
              {formatador.format(new Date(item.criadoEm))}
              {item.autor ? ` · ${item.autor}` : " · sistema"}
            </Text>
            {resumo(item.antes, item.depois) ? <Text type="code" size="2xs">{resumo(item.antes, item.depois)}</Text> : null}
          </VStack>
        ))}
        {cursor ? (
          <Button
            label="Carregar mais"
            variant="secondary"
            isLoading={carregando}
            onClick={() => void carregarMais()}
          />
        ) : null}
      </VStack>
    </Card>
  )
}
