"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { CHAVES_ALERGENICOS, type ChaveAlergenico, type EstadoAlergenico } from "@/lib/domain/alergenicos"
import { aplicarParcial, ErroApi } from "@/lib/http/cliente"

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

const OPCOES = [
  { value: "CONTEM", label: "Contém" },
  { value: "PODE_CONTER", label: "Pode conter" },
  { value: "NAO_CONTEM", label: "Não contém" },
  { value: "DESCONHECIDO", label: "Não sei" },
]

type Declaracao = { chave: ChaveAlergenico; estado: EstadoAlergenico }

function estadosIniciais(iniciais: Declaracao[]): Record<ChaveAlergenico, EstadoAlergenico> {
  const estados = Object.fromEntries(CHAVES_ALERGENICOS.map((chave) => [chave, "DESCONHECIDO"])) as Record<ChaveAlergenico, EstadoAlergenico>
  for (const item of iniciais) {
    if (CHAVES_ALERGENICOS.includes(item.chave)) estados[item.chave] = item.estado
  }
  return estados
}

/** RF-212 (#161): declaração de alergênicos do insumo, com padrão "Não sei" e sem gravar "Não contém" sozinho. */
export function SecaoAlergenicos({
  insumoId,
  iniciais,
  podeEditar,
}: {
  insumoId: string
  iniciais: Declaracao[]
  podeEditar: boolean
}) {
  const router = useRouter()
  const [estados, setEstados] = useState(() => estadosIniciais(iniciais))
  const [declarados, setDeclarados] = useState<Declaracao[]>(() => iniciais.filter((item) => item.estado !== "DESCONHECIDO"))
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [confirmandoTodos, setConfirmandoTodos] = useState(false)

  const contem = declarados.filter((item) => item.estado === "CONTEM")
  const podeConter = declarados.filter((item) => item.estado === "PODE_CONTER")

  async function salvar() {
    if (ocupado) return
    setOcupado(true)
    setErro("")
    setMensagem("")
    // "Não sei" não vira declaração: sem escolha, o insumo continua "não informado".
    const registros = CHAVES_ALERGENICOS.flatMap((chave) =>
      estados[chave] === "DESCONHECIDO" ? [] : [{ chave, estado: estados[chave] }],
    )
    try {
      await aplicarParcial(`/api/v1/insumos/${insumoId}/alergenicos`, { alergenicos: registros })
      setDeclarados(registros)
      setMensagem("Alergênicos salvos. Os produtos que usam este insumo foram recalculados.")
      router.refresh()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível salvar os alergênicos. Verifique a conexão e tente de novo.")
    } finally {
      setOcupado(false)
    }
  }

  function marcarTodosComoNaoContem() {
    setEstados(Object.fromEntries(CHAVES_ALERGENICOS.map((chave) => [chave, "NAO_CONTEM"])) as Record<ChaveAlergenico, EstadoAlergenico>)
    setConfirmandoTodos(false)
    setMensagem("Todos marcados como “Não contém”. Revise e salve para confirmar.")
  }

  return (
    <VStack gap={3}>
      <ConfirmacaoDestrutiva
        aberta={confirmandoTodos}
        aoFechar={() => setConfirmandoTodos(false)}
        titulo="Marcar todos como “Não contém”?"
        descricao="Isso declara que este insumo não contém nenhum dos 11 alergênicos. Revise antes de salvar — a etiqueta do produto depende dessa informação."
        rotuloAcao="Marcar todos"
        varianteAcao="primary"
        aoConfirmar={marcarTodosComoNaoContem}
      />
      <VStack gap={1}>
        <Heading level={2}>Alergênicos deste insumo</Heading>
        <Text type="supporting">
          Declare o que este insumo contém. O que ficar em “Não sei” não entra no rótulo e mantém a etiqueta em revisão.
        </Text>
      </VStack>
      {declarados.length === 0 ? (
        <Text type="supporting">
          Alergênicos: não informado. Sem essa declaração, os produtos que usam este insumo não conseguem liberar a etiqueta.
        </Text>
      ) : (
        <VStack gap={1}>
          {contem.length ? <Text>Contém: {contem.map((item) => NOMES[item.chave]).join(", ")}</Text> : null}
          {podeConter.length ? <Text>Pode conter: {podeConter.map((item) => NOMES[item.chave]).join(", ")}</Text> : null}
          {!contem.length && !podeConter.length ? <Text type="supporting">Nenhum alergênico marcado como presente.</Text> : null}
        </VStack>
      )}
      <Grid columns={{ minWidth: 145, max: 3 }} gap={2}>
        {CHAVES_ALERGENICOS.map((chave) => (
          <Selector
            key={chave}
            label={NOMES[chave]}
            value={estados[chave]}
            options={OPCOES}
            isDisabled={ocupado || !podeEditar}
            onChange={(valor) => {
              if (valor) setEstados((anterior) => ({ ...anterior, [chave]: valor as EstadoAlergenico }))
            }}
          />
        ))}
      </Grid>
      {erro ? (
        <Banner
          status="error"
          title="Não foi possível salvar os alergênicos"
          description={erro}
          collapsible={false}
          endContent={<Button label="Tentar de novo" variant="secondary" size="sm" isDisabled={ocupado} onClick={salvar} />}
        />
      ) : null}
      {mensagem ? <Text type="supporting">{mensagem}</Text> : null}
      {podeEditar ? (
        <HStack gap={2} wrap="wrap">
          <Button label="Salvar alergênicos" variant="primary" isLoading={ocupado} isDisabled={ocupado} onClick={salvar} />
          <Button label="Marcar todos como “Não contém”" variant="secondary" isDisabled={ocupado} onClick={() => setConfirmandoTodos(true)} />
        </HStack>
      ) : null}
    </VStack>
  )
}
