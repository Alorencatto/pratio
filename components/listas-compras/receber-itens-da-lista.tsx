"use client"

import { useRef, useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { CheckboxList, CheckboxListItem } from "@astryxdesign/core/CheckboxList"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { type ISODateString } from "@/lib/domain/datas"
import { postar } from "@/lib/http/cliente"
import type { registrarCompra } from "@/lib/services/compras-registradas"
import type { ItemDaListaDeCompras } from "./tipos"

export function ReceberItensDaLista({ listaId, itens, hoje }: {
  listaId: string
  itens: ItemDaListaDeCompras[]
  hoje: ISODateString
}) {
  const router = useRouter()
  const [aberta, setAberta] = useState(false)
  const [selecionados, setSelecionados] = useState<string[]>([])
  const [atualizaCusto, setAtualizaCusto] = useState<string[]>([])
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const tentativa = useRef<{ id: string; chave: string } | null>(null)

  async function iniciar() {
    setOcupado(true)
    setErro("")
    const chave = JSON.stringify([[...selecionados].sort(), atualizaCusto.length > 0])
    if (!tentativa.current || tentativa.current.chave !== chave) tentativa.current = { id: crypto.randomUUID(), chave }
    try {
      const resultado = await postar<Awaited<ReturnType<typeof registrarCompra>>>("/api/v1/compras", {
        id: tentativa.current.id, listaComprasId: listaId, data: hoje,
        itensDaLista: selecionados, atualizaCusto: atualizaCusto.length > 0,
      })
      router.push(`/estoque?vista=compras&compra=${encodeURIComponent(resultado.compra.id)}`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível iniciar a conferência.")
      setOcupado(false)
    }
  }

  if (!aberta) return <Button label="Conferir recebimento da lista" onClick={() => setAberta(true)} />

  return <VStack gap={3}>
    {erro && <Banner status="error" title={erro} collapsible={false} />}
    <CheckboxList label="Insumos para conferir" value={selecionados} onChange={setSelecionados} isDisabled={ocupado}>
      {itens.map((item) => <CheckboxListItem key={item.id} label={item.nome} value={item.id}
        isDisabled={selecionados.length >= 50 && !selecionados.includes(item.id)} />)}
    </CheckboxList>
    <CheckboxList label="Custos" value={atualizaCusto} onChange={setAtualizaCusto} isDisabled={ocupado}>
      <CheckboxListItem label="Atualizar o custo dos insumos ao confirmar o recebimento" value="atualizar" />
    </CheckboxList>
    <Button label="Continuar para conferência" variant="primary" isDisabled={!selecionados.length || ocupado} onClick={iniciar} />
  </VStack>
}
