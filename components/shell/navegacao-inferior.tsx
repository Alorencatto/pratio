"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { useMediaQuery } from "@astryxdesign/core/hooks"

const ATALHOS = [
  { label: "Hoje", href: "/hoje" },
  { label: "Pedidos", href: "/pedidos" },
  { label: "Produção", href: "/producao" },
  { label: "Cardápios", href: "/cardapios" },
  { label: "Produtos", href: "/produtos" },
] as const

/** Atalhos fixos no rodapé do celular (seção 21.6). O menu completo continua na gaveta lateral. */
export function NavegacaoInferior({ caminho }: { caminho: string }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  if (!celular) return null

  return (
    <nav aria-label="Atalhos" className="pratio-nav-inferior">
      <HStack gap={0} hAlign="between">
        {ATALHOS.map((atalho) => {
          const ativo = caminho === atalho.href || caminho.startsWith(`${atalho.href}/`)
          return (
            <StackItem key={atalho.href} size="fill">
              <Button
                label={atalho.label}
                href={atalho.href}
                variant={ativo ? "secondary" : "ghost"}
                size="sm"
                width="100%"
                aria-current={ativo ? "page" : undefined}
              />
            </StackItem>
          )
        })}
      </HStack>
    </nav>
  )
}
