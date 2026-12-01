import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { daDataDoBanco } from "@/lib/domain/datas"
import { naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

function dinheiro(centavos: number) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100) }
export async function gerarReciboDePedido(tenantId: string, pedidoId: string): Promise<{ numero: number; pdf: Uint8Array }> {
  const pedido = await prismaDoTenant(tenantId).pedido.findFirst({ where: { id: pedidoId }, include: { cliente: { select: { nome: true, telefone: true } }, tenant: { select: { nome: true, telefone: true, endereco: true } }, itens: { orderBy: { id: "asc" } }, pagamentos: { where: { status: "CONFIRMADO" }, orderBy: { createdAt: "asc" } } } })
  if (!pedido) throw naoEncontrado("Pedido")
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  doc.setFontSize(18); doc.text(pedido.tenant.nome, 15, 18)
  doc.setFontSize(12); doc.text(`Recibo do pedido #${pedido.numero}`, 15, 27)
  doc.setFontSize(10)
  doc.text(`Cliente: ${pedido.cliente.nome}`, 15, 36)
  doc.text(`Telefone: ${pedido.cliente.telefone}`, 15, 42)
  doc.text(`Entrega: ${daDataDoBanco(pedido.dataEntrega)} · ${pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"}`, 15, 48)
  autoTable(doc, { startY: 54, head: [["Item", "Qtd.", "Unitário", "Total"]], body: pedido.itens.map((i) => [i.nomeSnapshot, String(i.quantidade), dinheiro(i.precoUnitarioCentavos), dinheiro(i.totalCentavos)]), theme: "plain", styles: { fontSize: 9 } })
  const fim = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 65
  let y = fim + 8
  for (const [rotulo, valor] of [["Subtotal", pedido.subtotalCentavos], ["Desconto", -pedido.descontoCentavos], ["Taxa de entrega", pedido.taxaEntregaCentavos], ["Total", pedido.totalCentavos]] as const) { doc.text(`${rotulo}: ${dinheiro(valor)}`, 140, y, { align: "right" }); y += 6 }
  doc.text("Pagamentos", 15, y + 3); y += 9
  for (const pg of pedido.pagamentos) { doc.text(`${pg.metodo}: ${dinheiro(pg.valorCentavos)}`, 15, y); y += 5 }
  const pago = pedido.pagamentos.reduce((s, p) => s + p.valorCentavos, 0)
  if (pedido.sinalCentavos > 0) {
    doc.text(`Sinal combinado (${pedido.sinalPercentual}%): ${dinheiro(pedido.sinalCentavos)}`, 15, y + 2)
    y += 6
  }
  doc.text(`Saldo: ${dinheiro(Math.max(0, pedido.totalCentavos - pago))}`, 15, y + 2)
  const bytes = new Uint8Array(doc.output("arraybuffer"))
  return { numero: pedido.numero, pdf: bytes }
}
