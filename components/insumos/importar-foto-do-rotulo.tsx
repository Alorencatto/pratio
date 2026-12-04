"use client"

import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { FileInput } from "@astryxdesign/core/FileInput"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { LIMITE_FOTO_ROTULO } from "@/lib/domain/rotulo-importado"

export function ImportarFotoDoRotulo({ aoImportar }: { aoImportar: () => void }) {
  const [nome, setNome] = useState("")
  const [foto, setFoto] = useState<File | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const [criado, setCriado] = useState<{ id: string; nome: string } | null>(null)
  const nomeLimpo = nome.trim()

  async function importar() {
    if (!foto || ocupado || nomeLimpo.length < 2 || nomeLimpo.length > 80) return
    setOcupado(true)
    setErro("")
    setCriado(null)
    try {
      const formulario = new FormData()
      formulario.set("nome", nomeLimpo)
      formulario.set("imagem", foto)
      const resposta = await fetch("/api/v1/insumos/importacao/rotulo", { method: "POST", body: formulario })
      const dados = await resposta.json().catch(() => null)
      if (!resposta.ok || typeof dados?.id !== "string") {
        throw new Error(dados?.details?.[0]?.mensagem ?? dados?.error ?? "Não foi possível importar a foto. Tente novamente.")
      }
      setCriado({ id: dados.id, nome: nomeLimpo })
      setNome("")
      setFoto(null)
      aoImportar()
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível importar a foto.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={3}>
      <Text>Envie uma foto nítida da tabela nutricional. A IA cadastra o insumo com os valores que conseguir ler. O preço começa zerado.</Text>
      <TextInput label="Nome do insumo" value={nome} onChange={setNome} isRequired isDisabled={ocupado}
        status={nomeLimpo.length > 80 ? { type: "error", message: "Use até 80 caracteres." } : undefined} />
      <FileInput label="Foto do rótulo" description="JPEG, PNG ou WebP, até 5 MB." mode="dropzone"
        accept="image/jpeg,image/png,image/webp" maxSize={LIMITE_FOTO_ROTULO} value={foto}
        onChange={(valor) => setFoto(valor instanceof File ? valor : null)} isRequired isDisabled={ocupado} />
      <Button label={ocupado ? "Lendo rótulo…" : "Importar e cadastrar"} variant="primary"
        isDisabled={ocupado || !foto || nomeLimpo.length < 2 || nomeLimpo.length > 80} onClick={importar} />
      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      {criado ? <>
        <Banner status="success" title={`${criado.nome} foi cadastrado`}
          description="Confira os valores nutricionais e a embalagem no cadastro do insumo." collapsible={false} />
        <Button label="Abrir insumo" href={`/insumos/${criado.id}`} variant="secondary" />
      </> : null}
    </VStack>
  )
}
