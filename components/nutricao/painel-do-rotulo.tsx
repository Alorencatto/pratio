"use client"

import { Avatar } from "@astryxdesign/core/Avatar"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useMemo, useState } from "react"

import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { montarPrazoDaEtiqueta, validarDataFabricacao } from "@/lib/domain/prazo-da-etiqueta"
import { MENSAGEM_QUANTIDADE_ETIQUETAS, quantidadeDeEtiquetas } from "@/lib/domain/quantidade-etiquetas"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

export function PainelDoRotulo({
  produtoId,
  prontidao,
  nomeProduto,
  logoUrl,
  nomeNegocio,
  validadeDias,
  timezone = "America/Sao_Paulo",
}: {
  produtoId: string
  prontidao: { pronta: boolean; bloqueios: Array<{ codigo: string; mensagem: string }> }
  nomeProduto: string
  logoUrl?: string | null
  nomeNegocio?: string
  corPrimaria?: string | null
  validadeDias?: number | null
  timezone?: string
}) {
  const hoje = hojeNoFuso(timezone)
  const [valor, setValor] = useState("1")
  const [fabricacao, setFabricacao] = useState<ISODateString>(hoje)
  const [erroGeral, setErroGeral] = useState("")
  const quantidade = quantidadeDeEtiquetas(valor)
  const temLogo = Boolean(logoUrl)
  const validacaoFab = validarDataFabricacao(fabricacao, hoje)
  const prazo = useMemo(
    () => montarPrazoDaEtiqueta({ dataFabricacao: fabricacao, validadeDias: validadeDias ?? null }),
    [fabricacao, validadeDias],
  )

  function abrirEtiquetas(formato: "colorida" | "termica" | "pb") {
    setErroGeral("")
    if (quantidade === null) return
    if (!validacaoFab.ok) return
    try {
      const q = new URLSearchParams({
        formato,
        quantidade: String(quantidade),
        fabricacao,
      })
      window.open(`/api/v1/produtos/${produtoId}/etiqueta-pdf?${q}`, "_blank", "noopener")
    } catch {
      setErroGeral("Não foi possível gerar a etiqueta. Tente de novo.")
    }
  }

  return (
    <VStack gap={3}>
      <Heading level={2}>Rótulo nutricional</Heading>
      {prontidao.pronta ? (
        <Text>A etiqueta de 80 mm está disponível em PDF. Os valores continuam estimados e a revisão é do produtor.</Text>
      ) : (
        <Text>A ficha pode ser baixada como prévia. A etiqueta fica bloqueada enquanto houver pendência.</Text>
      )}
      {prontidao.bloqueios.map((item) => <Text key={item.codigo}>{item.mensagem}</Text>)}
      {!temLogo ? (
        <Banner
          status="info"
          title="Cadastre seu logo para a etiqueta sair com a sua marca"
          description="Em Configurações → Marca você envia o logo."
          collapsible={false}
          endContent={<Button label="Abrir Configurações" variant="secondary" href="/configuracoes" />}
        />
      ) : null}
      <Button label="Baixar ficha técnica" variant="secondary" onClick={() => window.open(`/api/v1/produtos/${produtoId}/ficha-pdf`, "_blank", "noopener")} />
      <VStack gap={2}>
        <Text weight="semibold">Pré-visualização</Text>
        {!prontidao.pronta ? (
          <Text size="sm" color="secondary">Pré-visualização desabilitada: resolva os bloqueios acima.</Text>
        ) : (
          <Card maxWidth={302} padding={4} elevation="low">
            <VStack gap={2} hAlign="center">
              <Avatar
                src={logoUrl ?? ""}
                name={nomeNegocio ?? "Negócio"}
                alt={`Logo de ${nomeNegocio ?? "negócio"}`}
                shape="circle"
                size="lg"
                tooltip={false}
              />
              {!logoUrl ? <Text size="sm" weight="semibold" justify="center">{nomeNegocio ?? "Seu negócio"}</Text> : null}
              <Text weight="bold" justify="center">{nomeProduto}</Text>
              {prazo.destaque ? (
                <Text size="sm" weight="semibold" justify="center">{prazo.destaque}</Text>
              ) : (
                <Text size="sm" color="secondary" justify="center">Informe a validade do produto para ver Fab/Val.</Text>
              )}
              <Text size="sm" color="secondary" justify="center">Peso e porção · ingredientes · tabela nutricional</Text>
              <Text size="sm" color="secondary" justify="center">{quantidade ?? 1} cópia(s) · 80 mm</Text>
            </VStack>
          </Card>
        )}
      </VStack>
      {prontidao.pronta ? (
        <>
          <DateInput
            label="Data de fabricação"
            value={fabricacao as DataAstryx}
            onChange={(v) => v && setFabricacao(v as ISODateString)}
            presentation="adaptive-bottom-sheet"
            description="A validade no rótulo é fabricação + dias de validade do produto."
            status={!validacaoFab.ok ? { type: "error", message: validacaoFab.mensagem } : undefined}
          />
          <TextInput
            label="Quantidade de etiquetas"
            value={valor}
            onChange={setValor}
            inputMode="numeric"
            description="O PDF terá uma etiqueta de 80 mm por página."
            status={quantidade === null ? { type: "error", message: MENSAGEM_QUANTIDADE_ETIQUETAS } : undefined}
          />
          {erroGeral ? (
            <Banner
              status="error"
              title={erroGeral}
              collapsible={false}
              endContent={<Button label="Tentar de novo" variant="secondary" onClick={() => abrirEtiquetas(temLogo ? "colorida" : "termica")} />}
            />
          ) : null}
          <HStack gap={2} wrap="wrap">
            <Button
              label={temLogo ? "Baixar com marca" : "Baixar etiqueta"}
              variant="primary"
              isDisabled={quantidade === null || !validacaoFab.ok}
              onClick={() => abrirEtiquetas(temLogo ? "colorida" : "termica")}
            />
            {temLogo ? (
              <Button
                label="Baixar em preto e branco"
                variant="secondary"
                isDisabled={quantidade === null || !validacaoFab.ok}
                onClick={() => abrirEtiquetas("pb")}
              />
            ) : null}
            <Button
              label="Baixar térmica (legado)"
              variant="ghost"
              isDisabled={quantidade === null || !validacaoFab.ok}
              onClick={() => abrirEtiquetas("termica")}
            />
          </HStack>
        </>
      ) : null}
      {/* Link acessível para leitores que preferem texto */}
      {!temLogo ? <Text size="sm"><Link href="/configuracoes">Ir para Configurações</Link></Text> : null}
    </VStack>
  )
}
