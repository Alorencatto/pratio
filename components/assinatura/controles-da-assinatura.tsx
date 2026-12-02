"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { postar } from "@/lib/http/cliente"

export function ControlesDaAssinatura({ status, codigoPlano, podeEditar }: { status: string; codigoPlano: string; podeEditar: boolean }) {
  const router = useRouter()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  if (!podeEditar || status === "CORTESIA") return null

  async function contratar() {
    setOcupado(true); setErro("")
    try { await postar("/api/v1/assinatura/trocar-plano", { codigo: "essencial" }); router.refresh() } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível iniciar a cobrança.") } finally { setOcupado(false) }
  }

  async function cancelar() {
    if (!window.confirm("Cancelar a assinatura e voltar ao plano Grátis? Seus dados serão mantidos.")) return
    setOcupado(true); setErro("")
    try { await postar("/api/v1/assinatura/cancelar"); router.refresh() } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível cancelar a assinatura.") } finally { setOcupado(false) }
  }

  return <HStack gap={3} wrap="wrap" vAlign="center">
    {codigoPlano !== "essencial" || status !== "ATIVA" ? <Button label="Assinar Essencial · R$ 39,90/mês" variant="primary" isLoading={ocupado} onClick={contratar} /> : null}
    {status === "ATIVA" ? <Button label="Cancelar assinatura" variant="secondary" isDisabled={ocupado} onClick={cancelar} /> : null}
    {erro ? <Text color="secondary">{erro}</Text> : null}
  </HStack>
}
