"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Text } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { formatarPercentualPtBr } from "@/lib/domain/formatacao"
import { margemAlvoMaximaPermitida, validarMargemAlvo } from "@/lib/domain/preco"
import { atualizar } from "@/lib/http/cliente"

export interface ConfigFinanceiraUI { margemPadraoPercent: number; taxaPixPercent: number; taxaCartaoPercent: number; impostoPercent: number; limiteDescontoPercent: number; limiteAlertaInflacaoPercent: number; janelaRendimentoLotes: number; limiteAlertaRendimentoPercent: number; custoHoraMaoDeObraCentavos: number; volumeMensalEstimado: number; arredondamentoPreco: "NENHUM" | "PROXIMO_0_50" | "PROXIMO_1_00" | "TERMINA_90" }
export function SecaoPrecosMargem({ inicial, podeEditar }: { inicial: ConfigFinanceiraUI; podeEditar: boolean }) {
  const [valor, setValor] = useState(inicial)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState("")
  const toast = useToast()
  const set = (campo: keyof ConfigFinanceiraUI, novo: number | string) => setValor((v) => ({ ...v, [campo]: novo }))
  const taxa = Math.max(valor.taxaPixPercent, valor.taxaCartaoPercent)
  const tetoMargem = margemAlvoMaximaPermitida(taxa, valor.impostoPercent)
  const erroMargem = validarMargemAlvo(valor.margemPadraoPercent, taxa, valor.impostoPercent)
  const erroTaxaPix = valor.taxaPixPercent < 0 || valor.taxaPixPercent >= 100 ? "Informe uma taxa entre 0% e 99,99%." : null
  const erroTaxaCartao = valor.taxaCartaoPercent < 0 || valor.taxaCartaoPercent >= 100 ? "Informe uma taxa entre 0% e 99,99%." : null
  const erroImposto = valor.impostoPercent < 0 || valor.impostoPercent >= 100 ? "Informe um imposto entre 0% e 99,99%." : null
  const erroVolume = valor.volumeMensalEstimado < 1 ? "Informe um volume mensal maior que zero." : null
  const erroCustoHora = valor.custoHoraMaoDeObraCentavos < 0 ? "O custo por hora não pode ser negativo." : null
  async function salvar() {
    if (erroMargem || erroTaxaPix || erroTaxaCartao || erroImposto || erroVolume || erroCustoHora) {
      setErro(erroMargem ?? erroTaxaPix ?? erroTaxaCartao ?? erroImposto ?? erroVolume ?? erroCustoHora ?? "Revise os campos destacados.")
      return
    }
    setErro(""); setSalvando(true)
    try { await atualizar("/api/v1/negocio/config-financeira", valor); toast({ body: "Preços e margem salvos", uniqueID: "config-financeira" }) }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a configuração.") }
    finally { setSalvando(false) }
  }
  return <VStack gap={4}>
    <Text type="supporting">A taxa considerada no preço sugerido usa a maior taxa entre Pix e cartão. A margem é sobre o preço (50% ≈ preço o dobro do custo líquido de taxas), não markup sobre o custo.</Text>
    <NumberInput
      label="Margem padrão (%)"
      description={`Máximo ${formatarPercentualPtBr(tetoMargem)} com as taxas atuais.`}
      value={valor.margemPadraoPercent}
      onChange={(n) => set("margemPadraoPercent", n ?? 0)}
      status={erroMargem ? { type: "error", message: erroMargem } : undefined}
      isDisabled={!podeEditar}
    />
    <NumberInput label="Taxa Pix (%)" value={valor.taxaPixPercent} onChange={(n) => set("taxaPixPercent", n ?? 0)} status={erroTaxaPix ? { type: "error", message: erroTaxaPix } : undefined} isDisabled={!podeEditar} />
    <NumberInput label="Taxa de cartão (%)" value={valor.taxaCartaoPercent} onChange={(n) => set("taxaCartaoPercent", n ?? 0)} status={erroTaxaCartao ? { type: "error", message: erroTaxaCartao } : undefined} isDisabled={!podeEditar} />
    <NumberInput label="Imposto (%)" value={valor.impostoPercent} onChange={(n) => set("impostoPercent", n ?? 0)} status={erroImposto ? { type: "error", message: erroImposto } : undefined} isDisabled={!podeEditar} />
    <NumberInput label="Limite de desconto sem aprovação (%)" value={valor.limiteDescontoPercent} onChange={(n) => set("limiteDescontoPercent", n ?? 0)} isDisabled={!podeEditar} />
    <NumberInput label="Alertar quando o custo subir acima de (%)" value={valor.limiteAlertaInflacaoPercent} onChange={(n) => set("limiteAlertaInflacaoPercent", n ?? 0)} isDisabled={!podeEditar} />
    <NumberInput label="Lotes usados na média de rendimento" value={valor.janelaRendimentoLotes} onChange={(n) => set("janelaRendimentoLotes", n ?? 5)} isIntegerOnly isDisabled={!podeEditar} />
    <NumberInput label="Alertar quando o rendimento desviar acima de (%)" value={valor.limiteAlertaRendimentoPercent} onChange={(n) => set("limiteAlertaRendimentoPercent", n ?? 10)} isDisabled={!podeEditar} />
    <CampoMoeda label="Custo da mão de obra por hora" value={valor.custoHoraMaoDeObraCentavos} onChange={(n) => set("custoHoraMaoDeObraCentavos", n)} status={erroCustoHora ? { type: "error", message: erroCustoHora } : undefined} />
    <NumberInput label="Volume mensal estimado (unidades)" value={valor.volumeMensalEstimado} onChange={(n) => set("volumeMensalEstimado", n ?? 0)} status={erroVolume ? { type: "error", message: erroVolume } : undefined} isDisabled={!podeEditar} />
    <Selector label="Arredondamento do preço" value={valor.arredondamentoPreco} onChange={(n) => n && set("arredondamentoPreco", n)} isDisabled={!podeEditar} options={[{ value: "NENHUM", label: "Centavo mais próximo" }, { value: "PROXIMO_0_50", label: "Próximo R$ 0,50" }, { value: "PROXIMO_1_00", label: "Próximo real inteiro" }, { value: "TERMINA_90", label: "Termina em ,90" }]} />
    {erro ? <Text color="secondary">{erro}</Text> : null}
    {podeEditar ? <Button label="Salvar preços e margem" variant="primary" isLoading={salvando} onClick={salvar} /> : null}
  </VStack>
}
