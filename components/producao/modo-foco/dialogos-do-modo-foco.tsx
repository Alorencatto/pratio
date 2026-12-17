"use client"

import type { DadosDoLote } from "@/components/estoque/campos-do-lote"
import type { DetalheDivergencia } from "@/lib/domain/divergencia-de-estoque"
import type { LoteDaOrdem } from "@/lib/services/ordens-producao"

import { DialogoConcluirDia } from "./dialogo-concluir-dia"
import { DialogoDivergencia, type EntradaRapidaDeSaldo } from "./dialogo-divergencia"
import { DialogoEtiquetasDoDia } from "./dialogo-etiquetas-do-dia"
import { FichaNoFoco } from "./ficha-no-foco"
import type { DadosDoModoFoco, ItemDoModoFoco } from "./tipos"

export function DialogosDoModoFoco({
  itemDaFicha,
  ficha,
  fichaAberta,
  aoFecharFicha,
  confirmandoBaixa,
  itens,
  lotesPorProduto,
  alterarLote,
  fecharConclusao,
  confirmarConclusao,
  baixando,
  divergencias,
  fecharDivergencias,
  registrarDivergencia,
  corrigirSaldo,
  erroDivergencia,
  lotesDoDia,
  etiquetasAbertas,
  fecharEtiquetas,
}: {
  itemDaFicha?: ItemDoModoFoco
  ficha?: DadosDoModoFoco["fichasTecnicas"][string]
  fichaAberta: boolean
  aoFecharFicha: () => void
  confirmandoBaixa: boolean
  itens: ItemDoModoFoco[]
  lotesPorProduto: Record<string, DadosDoLote>
  alterarLote: (produtoId: string, novo: DadosDoLote) => void
  fecharConclusao: () => void
  confirmarConclusao: () => void
  baixando: boolean
  divergencias: DetalheDivergencia[]
  fecharDivergencias: () => void
  registrarDivergencia: () => void
  corrigirSaldo: (entradas: EntradaRapidaDeSaldo[]) => void
  erroDivergencia: string | null
  lotesDoDia: LoteDaOrdem[]
  etiquetasAbertas: boolean
  fecharEtiquetas: () => void
}) {
  return (
    <>
      <FichaNoFoco
        nome={itemDaFicha?.nome ?? ""}
        quantidadePlanejada={itemDaFicha?.quantidadePlanejada ?? 0}
        ficha={ficha}
        aberta={fichaAberta}
        aoFechar={aoFecharFicha}
      />

      <DialogoConcluirDia
        aberta={confirmandoBaixa}
        itens={itens}
        lotes={lotesPorProduto}
        aoAlterarLote={alterarLote}
        aoFechar={fecharConclusao}
        aoConfirmar={confirmarConclusao}
        carregando={baixando}
      />

      {divergencias.length > 0 ? (
        <DialogoDivergencia
          key={divergencias.map((item) => `${item.insumoId}:${item.faltante}`).join("|")}
          aberta
          divergencias={divergencias}
          aoFechar={fecharDivergencias}
          aoRegistrarDivergencia={registrarDivergencia}
          aoCorrigirSaldo={corrigirSaldo}
          carregando={baixando}
          erro={erroDivergencia}
        />
      ) : null}

      {etiquetasAbertas && lotesDoDia.length > 0 ? (
        <DialogoEtiquetasDoDia
          aberta
          lotes={lotesDoDia}
          aoFechar={fecharEtiquetas}
        />
      ) : null}
    </>
  )
}
