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
import { formatarPercentual, formatarReais } from "@/lib/domain/rotulos"
import { postar } from "@/lib/http/cliente"

export interface ProdutoImpactado {
  id: string
  nome: string
  custoAntesCentavos: number
  custoDepoisCentavos: number
  margemAntesPercent: number
  margemDepoisPercent: number
  precoAtualCentavos: number
  precoSugeridoCentavos: number
  precoManual: boolean
  avisoMargemIncompativel?: boolean
}
type Linha = ProdutoImpactado & Record<string, unknown>
export function DialogoDeImpacto({ itens, alertas = [], onClose }: { itens: ProdutoImpactado[]; alertas?: { nome: string; percentual: number }[]; onClose: () => void }) {
  const [selecionados, setSelecionados] = useState(() => new Set(itens.filter((i) => !i.precoManual).map((i) => i.id)))
  const [aplicando, setAplicando] = useState(false)
  const [erro, setErro] = useState("")
  const toast = useToast()
  const colunas: TableColumn<Linha>[] = [
    { key: "selecionar", header: "Aplicar", renderCell: (p) => <Switch label={`Aplicar sugerido em ${p.nome}`} value={selecionados.has(p.id)} onChange={(checked) => setSelecionados((s) => { const novo = new Set(s); if (checked) novo.add(p.id); else novo.delete(p.id); return novo })} /> },
    {
      key: "nome",
      header: "Produto",
      renderCell: (p) =>
        p.avisoMargemIncompativel ? `${p.nome} (margem alvo incompatível com as taxas atuais)` : p.nome,
    },
    { key: "custo", header: "Custo antes → depois", renderCell: (p) => `${formatarReais(p.custoAntesCentavos)} → ${formatarReais(p.custoDepoisCentavos)}` },
    { key: "margem", header: "Margem antes → depois", renderCell: (p) => `${formatarPercentual(p.margemAntesPercent)} → ${formatarPercentual(p.margemDepoisPercent)}` },
    { key: "preco", header: "Preço atual / sugerido", renderCell: (p) => `${formatarReais(p.precoAtualCentavos)} / ${formatarReais(p.precoSugeridoCentavos)}` },
  ]
  async function aplicar() {
    setErro(""); setAplicando(true)
    try { await Promise.all([...selecionados].map((id) => postar(`/api/v1/produtos/${id}/recalcular`, { aplicarPrecoSugerido: true }))); toast({ body: "Preços sugeridos aplicados", uniqueID: "precos-sugeridos-aplicados" }); onClose() }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível aplicar todos os preços.") }
    finally { setAplicando(false) }
  }
  return <Dialog isOpen={itens.length > 0 || alertas.length > 0} onOpenChange={(open) => { if (!open) onClose() }} width="min(90vw, 70rem)" purpose="form"><VStack gap={4}><Heading level={2}>Impacto da alteração</Heading>{alertas.map((alerta) => <Text key={alerta.nome}>{alerta.nome} subiu {alerta.percentual.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%.</Text>)}<Text>Produtos que perderam margem: {itens.filter((item) => item.margemDepoisPercent < item.margemAntesPercent).length}</Text>{itens.length ? <Text>Revise o custo, a margem e o preço sugerido antes de aplicar o reajuste.</Text> : null}{erro ? <Text>{erro}</Text> : null}{itens.length ? <Table data={itens as Linha[]} columns={colunas} idKey="id" /> : null}{selecionados.size ? <Text>{selecionados.size} produto(s) selecionado(s)</Text> : null}<HStack gap={2} hAlign="end"><Button label="Agora não" variant="secondary" onClick={onClose} /><Button label="Aplicar preços sugeridos" variant="primary" isLoading={aplicando} isDisabled={!selecionados.size} onClick={aplicar} /></HStack></VStack></Dialog>
}
