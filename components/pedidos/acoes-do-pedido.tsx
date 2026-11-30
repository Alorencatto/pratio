"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { consultar, postar } from "@/lib/http/cliente"
import type { StatusPedido } from "@/lib/generated/prisma/enums"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
interface Pg { id: string; metodo: string; valorCentavos: number; status: string }
interface PedidoAcao { id: string; status: StatusPedido; statusPagamento: string; tipoEntrega: string; totalCentavos: number; subtotalCentavos: number; taxaEntregaCentavos: number; descontoCentavos: number; pagamentos: Pg[] }
const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v / 100)
const eventoPorStatus: Partial<Record<StatusPedido, string>> = { PENDENTE: "PEDIDO_RECEBIDO", CONFIRMADO: "PEDIDO_CONFIRMADO", EM_PRODUCAO: "EM_PRODUCAO", PRONTO: "PRONTO", SAIU_PARA_ENTREGA: "SAIU_PARA_ENTREGA", ENTREGUE: "ENTREGUE", CANCELADO: "CANCELADO" }

export function AcoesDoPedido({ pedido, proximos, podeEditar, podeEstornar }: { pedido: PedidoAcao; proximos: StatusPedido[]; podeEditar: boolean; podeEstornar: boolean }) {
  const router = useRouter()
  const [erro, setErro] = useState(""), [carregando, setCarregando] = useState(false)
  const [motivoCancelamento, setMotivoCancelamento] = useState(""), [metodo, setMetodo] = useState("PIX"), [valorPagamento, setValorPagamento] = useState(0)
  const [descontoTipo, setDescontoTipo] = useState("VALOR"), [desconto, setDesconto] = useState(0), [motivoDesconto, setMotivoDesconto] = useState("")
  const [estornoId, setEstornoId] = useState(""), [motivoEstorno, setMotivoEstorno] = useState(""), [dataNova, setDataNova] = useState("")
  async function executar(fn: () => Promise<unknown>) { setErro(""); setCarregando(true); try { await fn(); router.refresh() } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível atualizar o pedido.") } finally { setCarregando(false) } }
  async function avisar() {
    const evento = eventoPorStatus[pedido.status]; if (!evento) return
    const janela = window.open("about:blank", "_blank")
    if (janela) janela.opener = null
    await executar(async () => { const m = await consultar<{ href: string }>(`/api/v1/pedidos/${pedido.id}/mensagem?evento=${evento}`); await postar(`/api/v1/pedidos/${pedido.id}/notificacoes`, { evento }); if (janela) janela.location.href = m.href })
  }
  const saldo = Math.max(0, pedido.totalCentavos - pedido.pagamentos.filter((p) => p.status === "CONFIRMADO").reduce((s, p) => s + p.valorCentavos, 0))
  return <VStack gap={4}>
    {erro ? <Banner status="error" title="Ação não concluída" description={erro} collapsible={false} /> : null}
    {proximos.map((status) => <Button key={status} label={`Avançar para ${status.replaceAll("_", " ").toLocaleLowerCase("pt-BR")}`} variant="primary" isLoading={carregando} onClick={() => executar(() => postar(`/api/v1/pedidos/${pedido.id}/status`, { para: status }))} />)}
    {pedido.status !== "CANCELADO" ? <Button label="Avisar no WhatsApp" variant="secondary" isLoading={carregando} onClick={avisar} /> : null}
    {podeEditar && pedido.statusPagamento !== "PAGO" && pedido.status !== "CANCELADO" ? <VStack gap={2}><Heading level={3}>Registrar pagamento</Heading><Text>Saldo: {brl(saldo)}</Text><HStack gap={2} wrap="wrap"><Selector label="Método" value={metodo} onChange={(v) => setMetodo(v ?? "PIX")} options={[{ value: "PIX", label: "Pix" }, { value: "DINHEIRO", label: "Dinheiro" }, { value: "CARTAO", label: "Cartão" }, { value: "TRANSFERENCIA", label: "Transferência" }, { value: "OUTRO", label: "Outro" }]} /><CampoMoeda label="Valor do pagamento" value={valorPagamento} onChange={setValorPagamento} /><Button label="Registrar" variant="secondary" isLoading={carregando} onClick={() => executar(() => postar(`/api/v1/pedidos/${pedido.id}/pagamentos`, { metodo, valorCentavos: valorPagamento }))} /></HStack></VStack> : null}
    {podeEstornar && pedido.pagamentos.some((p) => p.status === "CONFIRMADO") ? <VStack gap={2}><Heading level={3}>Estornar lançamento</Heading><Selector label="Pagamento" value={estornoId} onChange={(v) => setEstornoId(v ?? "")} options={pedido.pagamentos.filter((p) => p.status === "CONFIRMADO").map((p) => ({ value: p.id, label: `${p.metodo} · ${brl(p.valorCentavos)}` }))} /><TextInput label="Motivo do estorno" value={motivoEstorno} onChange={setMotivoEstorno} /><Button label="Estornar pagamento" variant="secondary" isLoading={carregando} onClick={() => executar(() => postar(`/api/v1/pedidos/${pedido.id}/pagamentos/${estornoId}/estornar`, { motivo: motivoEstorno }))} isDisabled={!estornoId || motivoEstorno.trim().length < 3} /></VStack> : null}
    {podeEditar && !["ENTREGUE", "CANCELADO"].includes(pedido.status) ? <VStack gap={2}><Heading level={3}>Aplicar desconto</Heading><HStack gap={2} wrap="wrap"><Selector label="Formato" value={descontoTipo} onChange={(v) => setDescontoTipo(v ?? "VALOR")} options={[{ value: "VALOR", label: "Valor em reais" }, { value: "PERCENTUAL", label: "Percentual" }]} />{descontoTipo === "VALOR" ? <CampoMoeda label="Desconto" value={desconto} onChange={setDesconto} /> : <NumberInput label="Desconto (%)" min={0} max={100} value={desconto} onChange={setDesconto} />}<TextInput label="Motivo" value={motivoDesconto} onChange={setMotivoDesconto} /><Button label="Salvar desconto" variant="secondary" isLoading={carregando} onClick={() => executar(() => postar(`/api/v1/pedidos/${pedido.id}/desconto`, { desconto: descontoTipo === "VALOR" ? { tipo: "VALOR", centavos: desconto } : { tipo: "PERCENTUAL", percent: desconto }, motivo: motivoDesconto }))} isDisabled={motivoDesconto.trim().length < 3} /></HStack></VStack> : null}
    {podeEditar && !["ENTREGUE", "CANCELADO"].includes(pedido.status) ? <VStack gap={2}><Heading level={3}>Cancelar pedido</Heading><TextInput label="Motivo do cancelamento" value={motivoCancelamento} onChange={setMotivoCancelamento} /><Button label="Cancelar pedido" variant="destructive" isLoading={carregando} isDisabled={motivoCancelamento.trim().length < 3} onClick={() => executar(() => postar(`/api/v1/pedidos/${pedido.id}/cancelar`, { motivo: motivoCancelamento }))} /></VStack> : null}
    {podeEditar ? <VStack gap={2}><Heading level={3}>Duplicar pedido</Heading><DateInput label="Nova data de entrega" value={dataNova ? dataNova as DataAstryx : undefined} onChange={(v) => setDataNova(v ?? "")} presentation="adaptive-bottom-sheet" /><Button label="Duplicar pedido" variant="secondary" isLoading={carregando} isDisabled={!dataNova} onClick={() => executar(async () => { const novo = await postar<{ id: string }>(`/api/v1/pedidos/${pedido.id}/duplicar`, { dataEntrega: dataNova }); router.push(`/pedidos/${novo.id}`) })} /></VStack> : null}
    <Button label="Abrir recibo PDF" variant="secondary" href={`/api/v1/pedidos/${pedido.id}/recibo`} target="_blank" />
  </VStack>
}
