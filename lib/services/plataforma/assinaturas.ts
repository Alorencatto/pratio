import type { z } from "zod"

import { estadoDosModulosDoPlano, MODULOS_OPCIONAIS } from "@/lib/domain/modulos"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import type { esquemaOperacaoDeAssinatura } from "@/lib/schemas/plataforma-assinatura"

type Operacao = z.infer<typeof esquemaOperacaoDeAssinatura>

function meiaNoiteUtc(iso: string) {
  return new Date(`${iso}T12:00:00.000Z`)
}

export async function operarAssinaturaNaPlataforma(userId: string, tenantId: string, operacao: Operacao) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`plataforma-assinatura:${tenantId}`}))`
    const assinatura = await tx.assinaturaSaas.findUnique({
      where: { tenantId },
      select: {
        id: true,
        status: true,
        planoId: true,
        canceladaEm: true,
        proximaCobrancaEm: true,
        limitePedidosMesOverride: true,
        limiteProdutosOverride: true,
        limiteMembrosOverride: true,
        plano: { select: { codigo: true, modulosIncluidos: true } },
      },
    })
    if (!assinatura) throw naoEncontrado("Assinatura")

    if (operacao.acao === "pagamento") {
      await tx.assinaturaSaas.update({
        where: { tenantId },
        data: { status: "ATIVA", inadimplenteDesdeEm: null, suspenderEm: null, canceladaEm: null },
      })
      await tx.tenant.updateMany({ where: { id: tenantId, status: "SUSPENSO" }, data: { status: "ATIVO" } })
      await tx.auditLog.create({
        data: {
          tenantId, userId, entidade: "AssinaturaSaas", entidadeId: assinatura.id,
          acao: "REGISTRAR_PAGAMENTO_PLATAFORMA",
          depois: { valorCentavos: operacao.valorCentavos, data: operacao.data, referencia: operacao.referencia },
        },
      })
      return { ok: true }
    }

    if (operacao.acao === "aplicarModulosDoPlano") {
      const alvo = estadoDosModulosDoPlano(assinatura.plano.modulosIncluidos)
      const antes = await tx.tenantModulo.findMany({
        where: { tenantId },
        select: { modulo: true, ativo: true },
      })
      for (const modulo of MODULOS_OPCIONAIS) {
        await tx.tenantModulo.upsert({
          where: { tenantId_modulo: { tenantId, modulo } },
          create: { tenantId, modulo, ativo: alvo[modulo] },
          update: { ativo: alvo[modulo] },
        })
      }
      await tx.auditLog.create({
        data: {
          tenantId, userId, entidade: "TenantModulo", entidadeId: tenantId,
          acao: "APLICAR_MODULOS_DO_PLANO",
          antes: Object.fromEntries(antes.map((m) => [m.modulo, m.ativo])),
          depois: alvo,
        },
      })
      return { ok: true, modulos: alvo }
    }

    if (operacao.acao === "limites") {
      const antes = {
        limitePedidosMesOverride: assinatura.limitePedidosMesOverride,
        limiteProdutosOverride: assinatura.limiteProdutosOverride,
        limiteMembrosOverride: assinatura.limiteMembrosOverride,
      }
      const data = {
        ...(operacao.limitePedidosMesOverride !== undefined ? { limitePedidosMesOverride: operacao.limitePedidosMesOverride } : {}),
        ...(operacao.limiteProdutosOverride !== undefined ? { limiteProdutosOverride: operacao.limiteProdutosOverride } : {}),
        ...(operacao.limiteMembrosOverride !== undefined ? { limiteMembrosOverride: operacao.limiteMembrosOverride } : {}),
      }
      const atualizado = await tx.assinaturaSaas.update({
        where: { tenantId },
        data,
        select: { limitePedidosMesOverride: true, limiteProdutosOverride: true, limiteMembrosOverride: true },
      })
      await tx.auditLog.create({
        data: {
          tenantId, userId, entidade: "AssinaturaSaas", entidadeId: assinatura.id,
          acao: "ALTERAR_LIMITES_PLATAFORMA", antes, depois: atualizado,
        },
      })
      return atualizado
    }

    if (operacao.acao === "proximaCobranca") {
      const proxima = operacao.proximaCobrancaEm ? meiaNoiteUtc(operacao.proximaCobrancaEm) : null
      const atualizado = await tx.assinaturaSaas.update({
        where: { tenantId },
        data: { proximaCobrancaEm: proxima },
        select: { id: true, proximaCobrancaEm: true },
      })
      await tx.auditLog.create({
        data: {
          tenantId, userId, entidade: "AssinaturaSaas", entidadeId: assinatura.id,
          acao: "ALTERAR_PROXIMA_COBRANCA",
          antes: { proximaCobrancaEm: assinatura.proximaCobrancaEm?.toISOString() ?? null },
          depois: { proximaCobrancaEm: atualizado.proximaCobrancaEm?.toISOString() ?? null },
        },
      })
      return atualizado
    }

    if (operacao.acao === "trial") {
      if (operacao.operacao === "estender") {
        const trialAteEm = meiaNoiteUtc(operacao.trialAteEm!)
        if (trialAteEm.getTime() <= Date.now()) {
          throw conflito("TRIAL_INVALIDO", "A nova data do trial precisa ser no futuro.")
        }
        await tx.tenant.update({ where: { id: tenantId }, data: { status: "TRIAL", trialAteEm } })
        const atualizado = await tx.assinaturaSaas.update({
          where: { tenantId },
          data: { status: "TRIAL", canceladaEm: null, inadimplenteDesdeEm: null, suspenderEm: null },
          select: { id: true, status: true, plano: { select: { codigo: true } } },
        })
        await tx.auditLog.create({
          data: {
            tenantId, userId, entidade: "AssinaturaSaas", entidadeId: assinatura.id,
            acao: "ESTENDER_TRIAL_PLATAFORMA",
            depois: { trialAteEm: trialAteEm.toISOString(), status: atualizado.status, plano: atualizado.plano.codigo },
          },
        })
        return { ...atualizado, trialAteEm: trialAteEm.toISOString() }
      }

      const gratis = await tx.planoSaas.findUnique({ where: { codigo: "gratis" }, select: { id: true } })
      if (!gratis) throw conflito("PLANO_GRATIS_INDISPONIVEL", "O plano Grátis precisa ser configurado pela plataforma.")
      await tx.tenant.update({ where: { id: tenantId }, data: { status: "ATIVO", trialAteEm: null } })
      const atualizado = await tx.assinaturaSaas.update({
        where: { tenantId },
        data: {
          planoId: gratis.id, status: "ATIVA", canceladaEm: null,
          inadimplenteDesdeEm: null, suspenderEm: null, proximaCobrancaEm: null,
        },
        select: { id: true, status: true, plano: { select: { codigo: true } } },
      })
      await tx.auditLog.create({
        data: {
          tenantId, userId, entidade: "AssinaturaSaas", entidadeId: assinatura.id,
          acao: "ENCERRAR_TRIAL_PLATAFORMA",
          antes: { status: assinatura.status, plano: assinatura.plano.codigo },
          depois: { status: atualizado.status, plano: atualizado.plano.codigo },
        },
      })
      return atualizado
    }

    const dados = operacao.acao === "plano"
      ? { plano: await tx.planoSaas.findUnique({ where: { codigo: operacao.codigo }, select: { id: true, codigo: true } }) }
      : null
    if (operacao.acao === "plano" && !dados?.plano) throw conflito("PLANO_NAO_ENCONTRADO", "Plano não encontrado.")

    const antes = { status: assinatura.status, plano: assinatura.plano.codigo }
    const gratis = operacao.acao === "status" && operacao.status === "CANCELADA"
      ? await tx.planoSaas.findUnique({ where: { codigo: "gratis" }, select: { id: true } })
      : null

    const atualizado = await tx.assinaturaSaas.update({
      where: { tenantId },
      data: {
        ...(dados?.plano ? { planoId: dados.plano.id } : {}),
        ...(gratis ? { planoId: gratis.id, canceladaEm: new Date(), proximaCobrancaEm: null } : {}),
        ...(operacao.acao === "status" ? {
          status: operacao.status,
          ...(operacao.status === "INADIMPLENTE"
            ? { inadimplenteDesdeEm: new Date(), suspenderEm: new Date(Date.now() + 3 * 86_400_000) }
            : { inadimplenteDesdeEm: null, suspenderEm: null }),
          ...(operacao.status === "ATIVA" ? { canceladaEm: null } : {}),
        } : {}),
      },
      select: { id: true, status: true, plano: { select: { codigo: true } } },
    })

    await tx.auditLog.create({
      data: {
        tenantId, userId, entidade: "AssinaturaSaas", entidadeId: atualizado.id,
        acao: "ALTERAR_ASSINATURA_PLATAFORMA",
        antes,
        depois: { status: atualizado.status, plano: atualizado.plano.codigo },
      },
    })
    return atualizado
  })
}

export async function listarEventosWebhook(limite = 50) {
  return prisma.eventoWebhook.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(limite, 1), 100),
    select: { id: true, provedor: true, eventoId: true, tipo: true, processadoEm: true, erro: true, createdAt: true },
  })
}
