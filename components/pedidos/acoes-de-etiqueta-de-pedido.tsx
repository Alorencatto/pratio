import { Button } from "@astryxdesign/core/Button"

import type { ISODateString } from "@/lib/domain/datas"

type Props = { pedidoId: string } | { data: ISODateString; somenteEntregas?: boolean; status?: string }

export function AcoesDeEtiquetaDePedido(props: Props) {
  const individual = "pedidoId" in props
  const caminho = individual
    ? `/api/v1/pedidos/${props.pedidoId}/etiqueta-pdf`
    : "/api/v1/pedidos/etiquetas-pdf"
  const rotulo = individual ? "Imprimir etiqueta" : "Etiquetas do dia"
  const consulta = new URLSearchParams()
  if (!individual) {
    consulta.set("data", props.data)
    if (props.somenteEntregas) consulta.set("tipoEntrega", "ENTREGA")
    if (props.status) consulta.set("status", props.status)
  }
  return (
    <>
      {(["termica", "a4"] as const).map((formato) => {
        consulta.set("formato", formato)
        return <Button key={formato} label={`${rotulo} (${formato === "a4" ? "A4" : "térmica"})`} href={`${caminho}?${consulta}`} target="_blank" rel="noopener" />
      })}
    </>
  )
}
