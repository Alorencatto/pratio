"use client"

import { AlertDialog } from "@astryxdesign/core/AlertDialog"

/** Confirmação modal para excluir/desativar/anonimizar (padrão do formulário canônico). */
export function ConfirmacaoDestrutiva({
  aberta,
  aoFechar,
  titulo,
  descricao,
  rotuloAcao,
  aoConfirmar,
  carregando = false,
}: {
  aberta: boolean
  aoFechar: () => void
  titulo: string
  descricao: string
  rotuloAcao: string
  aoConfirmar: () => void | Promise<void>
  carregando?: boolean
}) {
  return (
    <AlertDialog
      isOpen={aberta}
      onOpenChange={(abertaAgora) => {
        if (!abertaAgora && !carregando) aoFechar()
      }}
      title={titulo}
      description={descricao}
      actionLabel={rotuloAcao}
      cancelLabel="Cancelar"
      actionVariant="destructive"
      isActionLoading={carregando}
      onAction={() => {
        void aoConfirmar()
      }}
    />
  )
}
