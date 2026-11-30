"use client"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Switch } from "@astryxdesign/core/Switch"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { postar } from "@/lib/http/cliente"

export interface ProdutoImpactado { id: string; nome: string; custoAntesCentavos: number; custoDepoisCentavos: number; margemAntesPercent: number; margemDepoisPercent: number; precoAtualCentavos: number; precoSugeridoCentavos: number; precoManual: boolean }
type Linha = ProdutoImpactado & Record<string, unknown>
const reais = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v / 100)
export function DialogoDeImpacto({ itens, onClose }: { itens: ProdutoImpactado[]; onClose: () => void }) {
  const [selecionados, setSelecionados] = useState(() => new Set(itens.filter((i) => !i.precoManual).map((i) => i.id)))
  const [aplicando, setAplicando] = useState(false)
  const [erro, setErro] = useState("")
  const toast = useToast()
  const colunas: TableColumn<Linha>[] = [
    { key: "selecionar", header: "Aplicar", renderCell: (p) => <Switch label={`Aplicar sugerido em ${p.nome}`} value={selecionados.has(p.id)} onChange={(checked) => setSelecionados((s) => { const novo = new Set(s); if (checked) novo.add(p.id); else novo.delete(p.id); return novo })} /> },
    { key: "nome", header: "Produto", renderCell: (p) => p.nome },
    { key: "custo", header: "Custo antes → depois", renderCell: (p) => `${reais(p.custoAntesCentavos)} → ${reais(p.custoDepoisCentavos)}` },
    { key: "margem", header: "Margem antes → depois", renderCell: (p) => `${p.margemAntesPercent.toFixed(1)}% → ${p.margemDepoisPercent.toFixed(1)}%` },
    { key: "preco", header: "Preço atual / sugerido", renderCell: (p) => `${reais(p.precoAtualCentavos)} / ${reais(p.precoSugeridoCentavos)}` },
  ]
  async function aplicar() {
    setErro(""); setAplicando(true)
    try { await Promise.all([...selecionados].map((id) => postar(`/api/v1/produtos/${id}/recalcular`, { aplicarPrecoSugerido: true }))); toast({ body: "Preços sugeridos aplicados", uniqueID: "precos-sugeridos-aplicados" }); onClose() }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível aplicar todos os preços.") }
    finally { setAplicando(false) }
  }
  return <Dialog isOpen={itens.length > 0} onOpenChange={(open) => { if (!open) onClose() }} width="min(90vw, 70rem)" purpose="form"><VStack gap={4}><Heading level={2}>Produtos impactados</Heading><Text>O custo e o preço sugerido foram recalculados. O preço praticado não muda sem sua confirmação.</Text>{erro ? <Text>{erro}</Text> : null}<Table data={itens as Linha[]} columns={colunas} idKey="id" />{selecionados.size ? <Text>{selecionados.size} produto(s) selecionado(s)</Text> : null}<HStack gap={2} hAlign="end"><Button label="Agora não" variant="secondary" onClick={onClose} /><Button label="Aplicar preços sugeridos" variant="primary" isLoading={aplicando} isDisabled={!selecionados.size} onClick={aplicar} /></HStack></VStack></Dialog>
}
