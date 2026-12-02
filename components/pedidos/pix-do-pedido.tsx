"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { Toast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

interface PixDoPedidoProps {
  brCode: string
  valor: string
  recebedor: string
  qrCodeDataUrl?: string
}

/**
 * Exibe Pix com QR Code e botão de copiar (Fase 2.6, RF-311).
 */
export function PixDoPedido({ brCode, valor, recebedor, qrCodeDataUrl }: PixDoPedidoProps) {
  const [copiado, setCopiado] = useState(false)

  async function copiar() {
    await navigator.clipboard.writeText(brCode)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 3000)
  }

  return (
    <Card>
      <VStack gap={4} hAlign="center">
        <Heading level={3}>Pagar com Pix</Heading>
        <Text size="lg" weight="semibold">{valor}</Text>
        <Text color="secondary">Recebedor: {recebedor}</Text>
        
        {qrCodeDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element, react/forbid-elements -- QR code gerado pelo servidor
          <img src={qrCodeDataUrl} alt="QR Code Pix" width={200} height={200} />
        ) : null}

        <VStack gap={2} width="100%">
          <Text size="sm" color="secondary">Código Pix copia e cola:</Text>
          <Text
            size="sm"
            style={{
              fontFamily: "monospace",
              wordBreak: "break-all",
              padding: "0.5rem",
              background: "var(--color-background-body)",
              borderRadius: "0.25rem",
            }}
          >
            {brCode}
          </Text>
        </VStack>

        <Button label="Copiar código Pix" variant="primary" size="lg" onClick={copiar} width="100%" />

        {copiado ? (
          <div style={{ position: "fixed", top: "1rem", right: "1rem", zIndex: 999 }}>
            <Card>
              <Text weight="semibold">✓ Código copiado</Text>
              <Text size="sm">Cole no app do seu banco para pagar</Text>
            </Card>
          </div>
        ) : null}
      </VStack>
    </Card>
  )
}
