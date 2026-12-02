"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"
import { useMediaQuery } from "@astryxdesign/core/hooks"

interface VitrineSeletorQuantidadeProps {
  quantidade: number
  onChange: (quantidade: number) => void
  max?: number
}

/**
 * Seletor de quantidade com alvos de 44px para mobile (seção 21.9, WCAG 2.5.5).
 * Botões lg (44px) em mobile, sm em desktop.
 */
export function VitrineSeletorQuantidade({ quantidade, onChange, max = 99 }: VitrineSeletorQuantidadeProps) {
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  
  return (
    <HStack gap={2} vAlign="center">
      <Button
        label="-"
        variant="secondary"
        size={isMobile ? "lg" : "sm"}
        onClick={() => onChange(Math.max(0, quantidade - 1))}
        isDisabled={quantidade <= 0}
        aria-label="Diminuir quantidade"
      />
      <Text weight="semibold" size={isMobile ? "lg" : "md"}>
        {quantidade}
      </Text>
      <Button
        label="+"
        variant="secondary"
        size={isMobile ? "lg" : "sm"}
        onClick={() => onChange(Math.min(max, quantidade + 1))}
        isDisabled={quantidade >= max}
        aria-label="Aumentar quantidade"
      />
    </HStack>
  )
}
