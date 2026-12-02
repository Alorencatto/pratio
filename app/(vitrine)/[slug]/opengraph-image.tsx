/* eslint-disable react/forbid-elements, react/forbid-dom-props */
import { ImageResponse } from "next/og"

import { obterVitrinePublica } from "@/lib/services/vitrine-publica"

export const runtime = "edge"
export const alt = "Cardápio"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  
  try {
    const dados = await obterVitrinePublica(slug)
    
    if (!dados) {
      return new ImageResponse(
        (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#EFF1F0",
            }}
          >
            <div style={{ fontSize: 48, color: "#1E6E4D" }}>Cardápio não encontrado</div>
          </div>
        ),
        { ...size },
      )
    }

    type ItemVitrine = {
      cardapioItemId: string
      produtoId: string
      nome: string
      precoCentavos: number
      esgotado: boolean
    }
    
    const itens = (dados.cardapio?.itens || []) as ItemVitrine[]
    const produtosDisponiveis = itens.filter((p) => !p.esgotado)
    const totalProdutos = produtosDisponiveis.length
    const primeiros3 = produtosDisponiveis.slice(0, 3)

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, #EFF1F0 0%, #D8E3DB 100%)",
            padding: "60px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "24px",
              background: "white",
              padding: "48px",
              borderRadius: "16px",
              boxShadow: "0 4px 24px rgba(0,0,0,0.1)",
              maxWidth: "900px",
            }}
          >
            <div
              style={{
                fontSize: 64,
                fontWeight: 700,
                color: "#1E6E4D",
                textAlign: "center",
              }}
            >
              {dados.negocio.nome}
            </div>
            
            <div
              style={{
                fontSize: 40,
                fontWeight: 600,
                color: "#2D3748",
                textAlign: "center",
              }}
            >
              {dados.cardapio?.titulo || "Cardápio"}
            </div>

            {totalProdutos > 0 ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  width: "100%",
                }}
              >
                {primeiros3.map((produto) => (
                  <div
                    key={produto.produtoId}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "16px",
                      background: "#F7FAFC",
                      borderRadius: "8px",
                    }}
                  >
                    <div style={{ fontSize: 28, color: "#2D3748" }}>{produto.nome}</div>
                    <div style={{ fontSize: 32, fontWeight: 700, color: "#E8783A" }}>
                      {(produto.precoCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </div>
                  </div>
                ))}
                {totalProdutos > 3 ? (
                  <div style={{ fontSize: 24, color: "#718096", textAlign: "center", marginTop: "8px" }}>
                    + {totalProdutos - 3} produtos disponíveis
                  </div>
                ) : null}
              </div>
            ) : (
              <div style={{ fontSize: 28, color: "#718096" }}>Nenhum produto disponível no momento</div>
            )}
          </div>
        </div>
      ),
      { ...size },
    )
  } catch {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#EFF1F0",
          }}
        >
          <div style={{ fontSize: 48, color: "#1E6E4D" }}>Cardápio Pratio</div>
        </div>
      ),
      { ...size },
    )
  }
}
