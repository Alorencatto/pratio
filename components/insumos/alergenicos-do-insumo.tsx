"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { CHAVES_ALERGENICOS, type ChaveAlergenico, type EstadoAlergenico } from "@/lib/domain/alergenicos"
import { ErroApi, aplicarParcial } from "@/lib/http/cliente"

export interface AlergenicoDoInsumo {
  chave: ChaveAlergenico
  estado: EstadoAlergenico
  observacao?: string | null
}

const NOMES: Record<ChaveAlergenico, string> = {
  TRIGO: "Trigo",
  GLUTEN: "Glúten",
  LEITE: "Leite",
  LACTOSE: "Lactose",
  OVO: "Ovo",
  SOJA: "Soja",
  AMENDOIM: "Amendoim",
  CASTANHAS: "Castanhas",
  PEIXE: "Peixe",
  CRUSTACEOS: "Crustáceos",
  SESAMO: "Gergelim",
}

const ROTULOS: Record<EstadoAlergenico, string> = {
  CONTEM: "Contém",
  PODE_CONTER: "Pode conter",
  NAO_CONTEM: "Não contém",
  DESCONHECIDO: "Não sei",
}

const OPCOES = (["CONTEM", "PODE_CONTER", "NAO_CONTEM", "DESCONHECIDO"] as const).map((estado) => ({
  value: estado,
  label: ROTULOS[estado],
}))

function estadosIniciais(alergenicos: AlergenicoDoInsumo[]): Record<ChaveAlergenico, EstadoAlergenico> {
  const estados = Object.fromEntries(CHAVES_ALERGENICOS.map((chave) => [chave, "DESCONHECIDO"])) as Record<ChaveAlergenico, EstadoAlergenico>
  for (const item of alergenicos) estados[item.chave] = item.estado
  return estados
}

/**
 * RF-212 (#161): declaração dos 11 alergênicos do insumo.
 * Nada começa como "Não contém": o padrão é "Não sei" até o produtor marcar.
 */
export function AlergenicosDoInsumo({
  insumoId,
  inicial,
  podeEditar,
}: {
  insumoId: string
  inicial: { declarado: boolean; alergenicos: AlergenicoDoInsumo[] }
  podeEditar: boolean
}) {
  const router = useRouter()
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  const [estados, setEstados] = useState(() => estadosIniciais(inicial.alergenicos))
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [confirmandoTodos, setConfirmandoTodos] = useState(false)

  const contem = CHAVES_ALERGENICOS.filter((chave) => estados[chave] === "CONTEM")
  const podeConter = CHAVES_ALERGENICOS.filter((chave) => estados[chave] === "PODE_CONTER")
  const declarado = CHAVES_ALERGENICOS.some((chave) => estados[chave] !== "DESCONHECIDO")

  async function salvar() {
    if (salvando) return
    setSalvando(true)
    setErro("")
    setMensagem("")
    try {
      await aplicarParcial(`/api/v1/insumos/${insumoId}/alergenicos`, {
        alergenicos: CHAVES_ALERGENICOS.map((chave) => ({ chave, estado: estados[chave] })),
      })
      setMensagem("Alergênicos salvos. Produtos que usam este insumo foram recalculados.")
      router.refresh()
    } catch (falha) {
      const detalhe = falha instanceof ErroApi ? falha.message : "Não foi possível salvar os alergênicos."
      setErro(`${detalhe} Suas escolhas continuam aqui; ajuste o que for preciso e tente de novo.`)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={2}>Alergênicos</Heading>
        <Text type="supporting">
          Declare o que este insumo contém, pode conter ou não contém. O padrão é “Não sei”: nada vira “Não contém”
          sem você marcar.
        </Text>
      </VStack>

      <VStack gap={1} aria-live="polite">
        {contem.length ? <Text weight="semibold">Contém: {contem.map((chave) => NOMES[chave]).join(", ")}</Text> : null}
        {podeConter.length ? <Text>Pode conter: {podeConter.map((chave) => NOMES[chave]).join(", ")}</Text> : null}
        {!declarado ? <Text type="supporting">Alergênicos: não informado.</Text> : null}
        {declarado && !contem.length && !podeConter.length ? (
          <Text type="supporting">Sem alergênicos marcados como “Contém” ou “Pode conter”.</Text>
        ) : null}
      </VStack>

      {podeEditar ? (
        <>
          <Grid columns={isMobile ? 1 : 3} gap={2}>
            {CHAVES_ALERGENICOS.map((chave) => (
              <Selector
                key={chave}
                label={NOMES[chave]}
                value={estados[chave]}
                options={OPCOES}
                isDisabled={salvando}
                onChange={(valor) => {
                  if (!valor) return
                  setEstados((anteriores) => ({ ...anteriores, [chave]: valor as EstadoAlergenico }))
                }}
              />
            ))}
          </Grid>
          <HStack gap={2} wrap="wrap">
            <Button label="Salvar alergênicos" variant="primary" isLoading={salvando} isDisabled={salvando} onClick={() => void salvar()} />
            <Button
              label="Marcar todos como Não contém"
              variant="secondary"
              isDisabled={salvando}
              onClick={() => setConfirmandoTodos(true)}
            />
          </HStack>
          <Text type="supporting">
            Só use “Marcar todos como Não contém” quando tiver certeza de que o insumo não tem nenhum dos 11
            alergênicos.
          </Text>
        </>
      ) : (
        <Grid columns={isMobile ? 1 : 3} gap={2}>
          {CHAVES_ALERGENICOS.map((chave) => (
            <HStack key={chave} gap={1} vAlign="center" wrap="wrap">
              <Text weight="semibold">{NOMES[chave]}:</Text>
              <Text>{ROTULOS[estados[chave]]}</Text>
            </HStack>
          ))}
        </Grid>
      )}

      {erro ? (
        <Banner
          status="error"
          title="Não foi possível salvar os alergênicos"
          description={erro}
          collapsible={false}
          endContent={podeEditar ? <Button label="Tentar de novo" variant="secondary" size="sm" onClick={() => void salvar()} /> : undefined}
        />
      ) : null}
      {mensagem ? <Banner status="success" title={mensagem} collapsible={false} /> : null}

      <ConfirmacaoDestrutiva
        aberta={confirmandoTodos}
        aoFechar={() => setConfirmandoTodos(false)}
        titulo="Marcar todos como Não contém?"
        descricao="Isso declara que o insumo não contém nenhum dos 11 alergênicos. Use só quando tiver certeza; depois clique em Salvar alergênicos."
        rotuloAcao="Marcar todos"
        varianteAcao="primary"
        aoConfirmar={() => {
          setEstados(Object.fromEntries(CHAVES_ALERGENICOS.map((chave) => [chave, "NAO_CONTEM"])) as Record<ChaveAlergenico, EstadoAlergenico>)
          setConfirmandoTodos(false)
        }}
      />
    </VStack>
  )
}
