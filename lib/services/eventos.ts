import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/**
 * Eventos de telemetria (Onda 3, seção 17).
 * Registra eventos do funil sem dados pessoais.
 */

type NomeEvento =
  | "cadastro"
  | "onboarding_passo_1"
  | "onboarding_passo_2"
  | "produto_criado"
  | "cardapio_publicado"
  | "pedido_criado"
  | "pedido_pago"
  | "lista_compras_gerada"

export async function registrarEvento(
  tenantId: string,
  nome: NomeEvento,
  propriedades?: Record<string, string | number | boolean>,
) {
  const db = prismaDoTenant(tenantId)

  try {
    await db.eventoProduto.create({
      data: {
        tenantId,
        nome,
        propriedades: propriedades ?? {},
      },
    })
  } catch (erro) {
    // Eventos não devem bloquear operações principais
    console.error("Erro ao registrar evento", { nome, erro })
  }
}

/**
 * Registra evento de forma não-bloqueante (fire-and-forget).
 */
export function registrarEventoAsync(
  tenantId: string,
  nome: NomeEvento,
  propriedades?: Record<string, string | number | boolean>,
): void {
  void registrarEvento(tenantId, nome, propriedades)
}
