import { notFound } from "next/navigation"
import type { Metadata } from "next"

import { FormularioConfiguracoes } from "@/components/configuracoes/formulario-configuracoes"
import { formatarTelefoneBR } from "@/lib/domain/telefone"
import { obterConfiguracaoDoNegocio } from "@/lib/services/configuracao-do-negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Configurações" }

/** RF-004 e RF-005: configuração do negócio e módulos. Só o Dono edita; os demais veem os campos bloqueados. */
export default async function PaginaDeConfiguracoes() {
  const contexto = await exigirContextoDoTenantNaPagina()
  const negocio = await obterConfiguracaoDoNegocio(contexto.tenantId)
  if (!negocio) notFound()
  const { nome, slug, tipoOperacao, onboardingConcluido } = negocio
  const valores = {
    descricao: negocio.descricao ?? "",
    email: negocio.email ?? "",
    telefone: formatarTelefoneBR(negocio.telefone),
    whatsapp: formatarTelefoneBR(negocio.whatsapp),
    corPrimaria: negocio.corPrimaria ?? "#16A34A",
    chavePix: negocio.chavePix ?? "",
    horarioCorte: negocio.horarioCorte ?? "",
    antecedenciaMinimaHoras: negocio.antecedenciaMinimaHoras,
    aceitaRetirada: negocio.aceitaRetirada,
    aceitaEntrega: negocio.aceitaEntrega,
    taxaEntregaPadraoCentavos: negocio.taxaEntregaPadraoCentavos,
    pedidoMinimoCentavos: negocio.pedidoMinimoCentavos,
    modulos: negocio.modulos,
  }
  return (
    <FormularioConfiguracoes
      podeEditar={contexto.papel === "DONO"}
      onboardingConcluido={onboardingConcluido}
      inicial={{ valores, nomeDoNegocio: nome, slug, tipoOperacao }}
    />
  )
}
