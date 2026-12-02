import { Card } from "@astryxdesign/core/Card"
import { Center } from "@astryxdesign/core/Center"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import Image from "next/image"
import type { ReactNode } from "react"

interface CascaAuthProps {
  titulo: string
  subtitulo?: string
  children: ReactNode
  rodape?: ReactNode
}

/** Moldura das telas públicas de autenticação (template `login-card`, seção 21.6). */
export function CascaAuth({ titulo, subtitulo, children, rodape }: CascaAuthProps) {
  return (
    <Center role="main" axis="both" padding={6} minHeight="100dvh">
      <VStack gap={4} hAlign="center" width="100%" maxWidth={440}>
        <Image src="/logo-pratio.png" alt="Pratio" width={140} height={140} priority unoptimized />
        <Card padding={8} width="100%">
          <VStack gap={6} hAlign="stretch">
            <VStack gap={1} hAlign="center">
              <Heading level={2} accessibilityLevel={1}>
                {titulo}
              </Heading>
              {subtitulo ? (
                <Text color="secondary" size="sm" justify="center">
                  {subtitulo}
                </Text>
              ) : null}
            </VStack>
            {children}
          </VStack>
        </Card>
        {rodape}
      </VStack>
    </Center>
  )
}
