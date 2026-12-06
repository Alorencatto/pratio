"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Text } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { margemMaximaExclusiva } from "@/lib/domain/preco"
import { atualizar } from "@/lib/http/cliente"

export interface ConfigFinanceiraUI { margemPadraoPercent: number; taxaPixPercent: number; taxaCartaoPercent: number; impostoPercent: number; limiteDescontoPercent: number; limiteAlertaInflacaoPercent: number; custoHoraMaoDeObraCentavos: number; volumeMensalEstimado: number; arredondamentoPreco: "NENHUM" | "PROXIMO_0_50" | "PROXIMO_1_00" | "TERMINA_90" }
export function SecaoPrecosMargem({ inicial, podeEditar }: { inicial: ConfigFinanceiraUI; podeEditar: boolean }) {
  const [valor, setValor] = useState(inicial)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState("")
  const toast = useToast()
  const set = (campo: keyof ConfigFinanceiraUI, novo: number | string) => setValor((v) => ({ ...v, [campo]: novo }))
  const taxa = Math.max(valor.taxaPixPercent, valor.taxaCartaoPercent)
  const tetoMargem = margemMaximaExclusiva(taxa, valor.impostoPercent)
  async function salvar() {
    setErro(""); setSalvando(true)
    try { await atualizar("/api/v1/negocio/config-financeira", valor); toast({ body: "Preços e margem salvos", uniqueID: "config-financeira" }) }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a configuração.") }
    finally { setSalvando(false) }
  }
  return <VStack gap={4}>
    <Text type="supporting">A taxa considerada no preço sugerido usa a maior taxa entre Pix e cartão. A margem é sobre o preço (50% ≈ preço o dobro do custo líquido de taxas), não markup sobre o custo.</Text>
    <NumberInput
      label="Margem padrão (%)"
      description={`Máximo ${tetoMargem.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% com as taxas atuais.`}
      value={valor.margemPadraoPercent}
      max={Math.max(0, tetoMargem - 0.01)}
      onChange={(n) => set("margemPadraoPercent", Math.min(n ?? 0, Math.max(0, tetoMargem - 0.01)))}
      isDisabled={!podeEditar}
    />
    <NumberInput label="Taxa Pix (%)" value={valor.taxaPixPercent} onChange={(n) => set("taxaPixPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Taxa de cartão (%)" value={valor.taxaCartaoPercent} onChange={(n) => set("taxaCartaoPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Imposto (%)" value={valor.impostoPercent} onChange={(n) => set("impostoPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Limite de desconto sem aprovação (%)" value={valor.limiteDescontoPercent} onChange={(n) => set("limiteDescontoPercent", n)} isDisabled={!podeEditar} />
    <NumberInput label="Alertar quando o custo subir acima de (%)" value={valor.limiteAlertaInflacaoPercent} onChange={(n) => set("limiteAlertaInflacaoPercent", n)} isDisabled={!podeEditar} />
    <CampoMoeda label="Custo da mão de obra por hora" value={valor.custoHoraMaoDeObraCentavos} onChange={(n) => set("custoHoraMaoDeObraCentavos", n)} />
    <NumberInput label="Volume mensal estimado (unidades)" value={valor.volumeMensalEstimado} onChange={(n) => set("volumeMensalEstimado", n)} isDisabled={!podeEditar} />
    <Selector label="Arredondamento do preço" value={valor.arredondamentoPreco} onChange={(n) => n && set("arredondamentoPreco", n)} isDisabled={!podeEditar} options={[{ value: "NENHUM", label: "Centavo mais próximo" }, { value: "PROXIMO_0_50", label: "Próximo R$ 0,50" }, { value: "PROXIMO_1_00", label: "Próximo real inteiro" }, { value: "TERMINA_90", label: "Termina em ,90" }]} />
    {erro ? <Text color="secondary">{erro}</Text> : null}
    {podeEditar ? <Button label="Salvar preços e margem" variant="primary" isLoading={salvando} onClick={salvar} /> : null}
  </VStack>
}
