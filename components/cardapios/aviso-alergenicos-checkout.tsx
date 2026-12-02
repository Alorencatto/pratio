import { Banner } from "@astryxdesign/core/Banner"

interface ItemComAlergenicos {
  nome: string
  alergenicos?: { revisado: boolean; contem: string[]; podeConter: string[] }
}

export function AvisoAlergenicosCheckout({
  linhas,
  itens,
}: {
  linhas: Array<{ cardapioItemId: string }>
  itens: Map<string, ItemComAlergenicos>
}) {
  const textos = linhas.flatMap((linha) => {
    const item = itens.get(linha.cardapioItemId)
    if (!item?.alergenicos) return []
    if (!item.alergenicos.revisado) return [`${item.nome}: alergênicos ainda não revisados.`]
    const partes = [
      ...item.alergenicos.contem.map((chave) => `contém ${chave.toLowerCase()}`),
      ...item.alergenicos.podeConter.map((chave) => `pode conter ${chave.toLowerCase()}`),
    ]
    return partes.length ? [`${item.nome}: ${partes.join(", ")}.`] : []
  })
  if (!linhas.some((linha) => itens.get(linha.cardapioItemId)?.alergenicos)) return null
  return (
    <Banner
      status="warning"
      title="Alergênicos"
      description={textos.join(" ") || "Nenhum alergênico declarado nos itens revisados."}
      collapsible={false}
    />
  )
}
