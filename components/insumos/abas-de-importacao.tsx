"use client"

import { useState } from "react"
import { Text } from "@astryxdesign/core/Text"

import { AbasDeFormulario } from "@/components/comuns/abas-de-formulario"
import { ImportacaoAssistidaIA } from "@/components/estoque/importacao-assistida-ia"
import { montarDadosInsumoDaImportacao } from "@/lib/domain/importacao-ia"
import { postar } from "@/lib/http/cliente"
import { ImportarCsv } from "./importar-csv"
import { ImportarFotoDoRotulo } from "./importar-foto-do-rotulo"

const ABAS = [
  { id: "importacao-csv", label: "CSV" },
  { id: "importacao-texto", label: "Lista de texto" },
  { id: "importacao-rotulo", label: "Foto do rótulo" },
]

export function AbasDeImportacao({ aoImportar, permiteNutricao }: { aoImportar: () => void; permiteNutricao: boolean }) {
  const [ativa, setAtiva] = useState(ABAS[0].id)

  return (
    <AbasDeFormulario abas={ABAS} ativa={ativa} aoMudar={setAtiva}>
      {ativa === "importacao-csv" ? <ImportarCsv aoImportar={aoImportar} /> : null}
      {ativa === "importacao-texto" ? <ImportacaoAssistidaIA onConfirmar={async (itens) => {
        for (const item of itens) {
          await postar("/api/v1/insumos", montarDadosInsumoDaImportacao(item))
        }
        aoImportar()
      }} /> : null}
      {ativa === "importacao-rotulo" ? (
        permiteNutricao ? <ImportarFotoDoRotulo aoImportar={aoImportar} /> : (
          <Text>A importação por foto requer o módulo de nutrição.</Text>
        )
      ) : null}
    </AbasDeFormulario>
  )
}
