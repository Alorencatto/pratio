"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Link } from "@astryxdesign/core/Link"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { postar } from "@/lib/http/cliente"

export function PaginaDoConvite({ token, convite }: { token: string; convite: { nomeNegocio: string; papel: string } | null }) {
  const router = useRouter()
  const [erro, setErro] = useState("")
  const [tentando, setTentando] = useState(Boolean(convite))
  const destino = `/convites/${encodeURIComponent(token)}`

  useEffect(() => {
    if (!convite) return
    postar("/api/auth/convites/" + encodeURIComponent(token)).then(() => { router.replace("/hoje"); router.refresh() }).catch((e) => { setTentando(false); if (e?.status !== 401) setErro(e instanceof Error ? e.message : "Não foi possível aceitar o convite.") })
  }, [convite, router, token])

  if (!convite) return <VStack gap={4}><Banner status="error" title="Convite inválido ou expirado" description="Peça ao Dono do negócio um novo link." collapsible={false} /><Button label="Ir para o login" variant="secondary" href="/login" /></VStack>
  if (tentando) return <Text color="secondary">Verificando seu acesso…</Text>
  return <VStack gap={4}><Text>Seu papel será <strong>{convite.papel.toLowerCase()}</strong>.</Text>{erro ? <Banner status="error" title={erro} collapsible={false} /> : null}<Button label="Entrar para aceitar" variant="primary" href={`/login?destino=${encodeURIComponent(destino)}`} /><Button label="Criar conta para aceitar" variant="secondary" href={`/cadastro?convite=${encodeURIComponent(token)}`} /><Link href="/login" type="supporting">Já tenho uma conta</Link></VStack>
}
