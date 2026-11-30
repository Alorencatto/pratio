import { slugEhValido, SLUGS_RESERVADOS } from "@/lib/domain/slug"
import { slugEstaEmUso } from "@/lib/services/plataforma/slug"

export type MotivoSlug = "FORMATO" | "RESERVADO" | "EM_USO"

/** Diz se o endereço pode ser usado pelo negócio atual, com o motivo quando não pode. */
export async function verificarSlug(slug: string, tenantId: string): Promise<{ disponivel: boolean; motivo?: MotivoSlug }> {
  if (!slugEhValido(slug)) return { disponivel: false, motivo: SLUGS_RESERVADOS.has(slug) ? "RESERVADO" : "FORMATO" }
  if (await slugEstaEmUso(slug, tenantId)) return { disponivel: false, motivo: "EM_USO" }
  return { disponivel: true }
}
