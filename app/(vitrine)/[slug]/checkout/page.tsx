import { Suspense } from "react"
import { notFound } from "next/navigation"
import { Card } from "@astryxdesign/core/Card"
import { Heading } from "@astryxdesign/core/Text"
import { obterVitrinePublica } from "@/lib/services/vitrine-publica"
import { CheckoutPublico } from "@/components/cardapios/checkout-publico"
import { Carregando } from "@/components/shell/carregando"

export default async function PaginaCheckout({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const dados = await obterVitrinePublica(slug)
  if (!dados?.cardapio) notFound()
  return (
    <main>
      <Card>
        <Heading level={1}>
          Finalizar {dados.negocio.termos.pedido.singular.toLowerCase()}
        </Heading>
        <CheckoutPublico
          slug={slug}
          cardapioId={dados.cardapio.id}
          sinalPercentual={dados.cardapio.sinalPercentual}
          aceitaEntrega={dados.negocio.aceitaEntrega}
          aceitaRetirada={dados.negocio.aceitaRetirada}
          taxaEntregaPadraoCentavos={dados.negocio.taxaEntregaPadraoCentavos}
          itensCardapio={dados.cardapio.itens.map((item) => ({
            cardapioItemId: item.cardapioItemId,
            nome: item.nome,
            precoCentavos: item.precoCentavos,
            alergenicos: item.alergenicos,
          }))}
          termoPedido={dados.negocio.termos.pedido.singular}
          politicasComerciais={dados.negocio.politicasComerciais}
        />
      </Card>
    </main>
  )
}
