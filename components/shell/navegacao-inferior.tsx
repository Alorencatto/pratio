"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { useMediaQuery } from "@astryxdesign/core/hooks"

const ATALHOS = [
  { label: "Hoje", href: "/hoje" },
  { label: "Pedidos", href: "/pedidos" },
  { label: "Cardápios", href: "/cardapios" },
  { label: "Produtos", href: "/produtos" },
] as const

/** Atalhos fixos no rodapé do celular (seção 21.6). O menu completo continua na gaveta lateral. */
export function NavegacaoInferior({ caminho, pedidosNovos = 0 }: { caminho: string; pedidosNovos?: number }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  if (!celular) return null

  const ocultarFab =
    caminho.startsWith("/pedidos/novo") ||
    caminho.startsWith("/produtos/novo") ||
    caminho.startsWith("/produtos/") ||
    caminho.startsWith("/receitas/nova") ||
    caminho.startsWith("/receitas/") ||
    caminho.startsWith("/insumos/novo") ||
    caminho.startsWith("/insumos/") ||
    caminho.startsWith("/cardapios/") ||
    caminho.startsWith("/configuracoes") ||
    caminho.startsWith("/equipe") ||
    caminho.startsWith("/assinatura") ||
    caminho.startsWith("/financeiro") ||
    caminho.startsWith("/estoque") ||
    caminho.startsWith("/fornecedores") ||
    caminho.startsWith("/clientes") ||
    /^\/pedidos\/[^/]+/.test(caminho)

  return (
    <>
      <nav aria-label="Atalhos" className="pratio-nav-inferior">
        <HStack gap={0} hAlign="between">
          {ATALHOS.map((atalho) => {
            const ativo = caminho === atalho.href || caminho.startsWith(`${atalho.href}/`)
            return (
              <StackItem key={atalho.href} size="fill">
                <Button
                  label={atalho.href === "/pedidos" && pedidosNovos ? `Pedidos (${pedidosNovos})` : atalho.label}
                  href={atalho.href}
                  variant={ativo ? "secondary" : "ghost"}
                  size="lg"
                  width="100%"
                  aria-current={ativo ? "page" : undefined}
                />
              </StackItem>
            )
          })}
        </HStack>
      </nav>
      {ocultarFab ? null : (
        <aside aria-label="Ação rápida" className="pratio-fab">
          <Button
            label="Novo pedido"
            href="/pedidos/novo"
            variant="primary"
            size="lg"
            elevation="high"
          />
        </aside>
      )}
    </>
  )
}
