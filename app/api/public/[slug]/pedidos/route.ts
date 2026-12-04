import { NextResponse, after } from "next/server"
import { ErroDeNegocio } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { verificarRateLimitOuLancar } from "@/lib/http/rate-limit-postgres-helper"
import { esquemaCheckoutPublico } from "@/lib/schemas/cardapio"
import { criarPedidoDaVitrine } from "@/lib/services/pedidos"
import { buscarCardapioPublico } from "@/lib/services/vitrine-publica"
import { avisarPedidoDaVitrine } from "@/lib/services/aviso-de-pedido"
import { registrarEvento } from "@/lib/services/eventos"

interface Params extends Record<string, string> { slug: string }
export const POST = rota<Params>(async ({ corpo, params, request, ip }) => {
  const dados = esquemaCheckoutPublico.parse(corpo)
  
  await verificarRateLimitOuLancar({ chave: `checkout:${ip}`, limite: 12, janelaSegundos: 600 })
  
  const chave = request.headers.get("Idempotency-Key")
  if (!chave || chave.length < 16 || chave.length > 128) throw new ErroDeNegocio(422, "CHAVE_IDEMPOTENCIA_OBRIGATORIA", "Atualize a página do checkout e tente enviar o pedido novamente.")
  const cardapio = await buscarCardapioPublico(params.slug, dados.cardapioId)
  if (!cardapio) throw new ErroDeNegocio(404, "CARDAPIO_NAO_ENCONTRADO", "O cardápio não está mais disponível.")
  const resultado = await criarPedidoDaVitrine(cardapio.tenantId, cardapio.cardapioId, chave, dados)
  
  if (!resultado.repetido) {
    after(() => avisarPedidoDaVitrine(cardapio.tenantId, resultado.pedido))
    after(() => registrarEvento(cardapio.tenantId, "pedido_criado"))
  }
  
  return NextResponse.json({
    pedido: { numero: resultado.pedido.numero, totalCentavos: resultado.pedido.totalCentavos, sinalPercentual: resultado.pedido.sinalPercentual, sinalCentavos: resultado.pedido.sinalCentavos, publicToken: resultado.pedido.publicToken },
    chavePix: resultado.chavePix,
    repetido: resultado.repetido,
  }, { status: resultado.repetido ? 200 : 201 })
})
