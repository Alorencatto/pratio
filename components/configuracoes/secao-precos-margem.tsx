"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { atualizar } from "@/lib/http/cliente"

export interface ConfigFinanceiraUI { margemPadraoPercent: number; taxaPixPercent: number; taxaCartaoPercent: number; impostoPercent: number; limiteDescontoPercent: number; custoHoraMaoDeObraCentavos: number; volumeMensalEstimado: number; arredondamentoPreco: "NENHUM" | "PROXIMO_0_50" | "PROXIMO_1_00" | "TERMINA_90" }
export function SecaoPrecosMargem({ inicial, podeEditar }: { inicial: ConfigFinanceiraUI; podeEditar: boolean }) {
  const [valor, setValor] = useState(inicial)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState("")
  const toast = useToast()
  const set = (campo: keyof ConfigFinanceiraUI, novo: number | string) => setValor((v) => ({ ...v, [campo]: novo }))
  async function salvar() {
    setErro(""); setSalvando(true)
    try { await atualizar("/api/v1/negocio/config-financeira", valor); toast({ body: "Preços e margem salvos", uniqueID: "config-financeira" }) }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a configuração.") }
    finally { setSalvando(false) }
  }
  return <Card><VStack gap={4}>
    <Heading level={2}>Preços e margem</Heading>
    <Text type="supporting">A taxa considerada no preço sugerido usa a maior taxa entre Pix e cartão.</Text>
    <NumberInput label="Margem padrão (%)" value={valor.margemPadraoPercent} onChange={(n) => set("margemPadraoPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Taxa Pix (%)" value={valor.taxaPixPercent} onChange={(n) => set("taxaPixPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Taxa de cartão (%)" value={valor.taxaCartaoPercent} onChange={(n) => set("taxaCartaoPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Imposto (%)" value={valor.impostoPercent} onChange={(n) => set("impostoPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Limite de desconto sem aprovação (%)" value={valor.limiteDescontoPercent} onChange={(n) => set("limiteDescontoPercent", n)} isDisabled={!podeEditar} />
    <CampoMoeda label="Custo da mão de obra por hora" value={valor.custoHoraMaoDeObraCentavos} onChange={(n) => set("custoHoraMaoDeObraCentavos", n)} />
    <NumberInput label="Volume mensal estimado (unidades)" value={valor.volumeMensalEstimado} onChange={(n) => set("volumeMensalEstimado", n)} isDisabled={!podeEditar} />
    <Selector label="Arredondamento do preço" value={valor.arredondamentoPreco} onChange={(n) => n && set("arredondamentoPreco", n)} isDisabled={!podeEditar} options={[{ value: "NENHUM", label: "Centavo mais próximo" }, { value: "PROXIMO_0_50", label: "Próximo R$ 0,50" }, { value: "PROXIMO_1_00", label: "Próximo real inteiro" }, { value: "TERMINA_90", label: "Termina em ,90" }]} />
    {erro ? <Text color="secondary">{erro}</Text> : null}
    {podeEditar ? <Button label="Salvar preços e margem" variant="primary" isLoading={salvando} onClick={salvar} /> : null}
  </VStack></Card>
}
