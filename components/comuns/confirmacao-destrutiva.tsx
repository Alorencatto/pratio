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
  varianteAcao = "destructive",
}: {
  aberta: boolean
  aoFechar: () => void
  titulo: string
  descricao: string
  rotuloAcao: string
  aoConfirmar: () => void | Promise<void>
  carregando?: boolean
  /** Padrão destructive (excluir); use primary para ações reversíveis como aplicar preço. */
  varianteAcao?: "destructive" | "primary" | "secondary"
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
      actionVariant={varianteAcao}
      isActionLoading={carregando}
      onAction={() => {
        void aoConfirmar()
      }}
    />
  )
}
