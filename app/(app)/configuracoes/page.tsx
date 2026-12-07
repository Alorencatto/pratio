import { notFound } from "next/navigation"
import { Suspense } from "react"
import type { Metadata } from "next"

import { Carregando } from "@/components/shell/carregando"
import { formatarTelefoneBR } from "@/lib/domain/telefone"
import { PainelConfiguracoes } from "@/components/configuracoes/painel-configuracoes"
import { obterConfigFinanceira } from "@/lib/services/config-financeira"
import { obterConfiguracaoDoNegocio } from "@/lib/services/configuracao-do-negocio"
import { obterFuncionamento } from "@/lib/services/agenda"
import { podeEditarAgenda } from "@/lib/domain/permissoes"
import { listarVinculosDoTenant } from "@/lib/services/plataforma/assistente-vinculos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Configurações" }

/** RF-004/RF-005 e #130: Dono edita negócio; qualquer membro gerencia o vínculo do assistente. */
export default function PaginaDeConfiguracoes() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDasConfiguracoes />
    </Suspense>
  )
}

async function ConteudoDasConfiguracoes() {
  const contexto = await exigirContextoDoTenantNaPagina()
  const podeEditarNegocio = contexto.papel === "DONO"
  const podeFuncionamento = podeEditarAgenda(contexto.papel)
  const [negocio, financeiro, vinculos, funcionamento] = await Promise.all([
    obterConfiguracaoDoNegocio(contexto.tenantId),
    obterConfigFinanceira(contexto.tenantId),
    listarVinculosDoTenant(contexto.tenantId),
    podeFuncionamento ? obterFuncionamento(contexto.tenantId) : Promise.resolve(null),
  ])
  if (!negocio) notFound()
  const { nome, slug, tipoOperacao, onboardingConcluido } = negocio
  const valores = {
    documento: negocio.documento ?? "",
    descricao: negocio.descricao ?? "",
    email: negocio.email ?? "",
    telefone: formatarTelefoneBR(negocio.telefone),
    whatsapp: formatarTelefoneBR(negocio.whatsapp),
    corPrimaria: negocio.corPrimaria ?? "#16A34A",
    termos: negocio.termos,
    politicasComerciais: negocio.politicasComerciais ?? "",
    chavePix: negocio.chavePix ?? "",
    sinalPadraoPercentual: String(negocio.sinalPadraoPercentual),
    pixNomeRecebedor: negocio.pixNomeRecebedor ?? "",
    pixCidadeRecebedor: negocio.pixCidadeRecebedor ?? "",
    horarioCorte: negocio.horarioCorte ?? "",
    antecedenciaMinimaHoras: negocio.antecedenciaMinimaHoras,
    aceitaRetirada: negocio.aceitaRetirada,
    aceitaEntrega: negocio.aceitaEntrega,
    taxaEntregaPadraoCentavos: negocio.taxaEntregaPadraoCentavos,
    pedidoMinimoCentavos: negocio.pedidoMinimoCentavos,
    modulos: negocio.modulos,
  }
  return (
    <PainelConfiguracoes
      negocioInicial={{ valores, nomeDoNegocio: nome, slug, tipoOperacao, logoUrl: negocio.logoUrl, onboardingConcluido }}
      financeiroInicial={financeiro}
      vinculosInicial={vinculos.itens}
      podeEditarNegocio={podeEditarNegocio}
      podeVerUsoAssistente={podeEditarNegocio || contexto.papel === "GERENTE"}
      funcionamentoInicial={funcionamento}
    />
  )
}
