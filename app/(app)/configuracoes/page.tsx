import { CustosIndiretos } from "@/components/configuracoes/custos-indiretos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"
import type { Metadata } from "next"

import { FormularioConfiguracoes } from "@/components/configuracoes/formulario-configuracoes"
import { Carregando } from "@/components/shell/carregando"
import { formatarTelefoneBR } from "@/lib/domain/telefone"
import { SecaoPrecosMargem } from "@/components/configuracoes/secao-precos-margem"
import { VStack } from "@astryxdesign/core/VStack"
import { obterConfigFinanceira } from "@/lib/services/config-financeira"
import { obterConfiguracaoDoNegocio } from "@/lib/services/configuracao-do-negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Configurações" }

/** RF-004 e RF-005: configuração do negócio e módulos. Só o Dono edita; os demais veem os campos bloqueados. */
export default function PaginaDeConfiguracoes() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDasConfiguracoes />
    </Suspense>
  )
}

// Leituras de sessão e banco ficam dentro de <Suspense> (Cache Components), sem `instant = false`.
async function ConteudoDasConfiguracoes() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (contexto.papel !== "DONO") redirect("/hoje")
  const [negocio, financeiro] = await Promise.all([obterConfiguracaoDoNegocio(contexto.tenantId), obterConfigFinanceira(contexto.tenantId)])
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
    <VStack gap={5}>
    <FormularioConfiguracoes
      podeEditar={true}
      onboardingConcluido={onboardingConcluido}
      inicial={{ valores, nomeDoNegocio: nome, slug, tipoOperacao, logoUrl: negocio.logoUrl }}
    />
    <CustosIndiretos inicial={await prismaDoTenant(contexto.tenantId).custoIndireto.findMany({ orderBy: { nome: "asc" } })} />
    <SecaoPrecosMargem inicial={financeiro} podeEditar={true} />
    </VStack>
  )
}
