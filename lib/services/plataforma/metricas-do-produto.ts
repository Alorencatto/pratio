import { prisma } from "@/lib/prisma"

interface Metricas {
  negocios: number
  elegiveisAtivacao: number
  ativados: number
  medianaMinutosAteCardapio: number | null
  elegiveisRetencao: number
  retidos: number
  produtosAtivos: number
  produtosComCusto: number
}

/** Seção 17. Consulta exclusiva da plataforma, com projeção agregada e sem dados de contato. */
export async function obterMetricasDoProduto(): Promise<Metricas> {
  const [metricas] = await prisma.$queryRaw<Metricas[]>`
    WITH cadastros AS (
      SELECT t.id, COALESCE(aceite.instante, t."createdAt") AS inicio
      FROM tenants t
      LEFT JOIN LATERAL (
        SELECT MIN(a."createdAt") AS instante
        FROM audit_logs a
        WHERE a."tenantId" = t.id AND a.entidade = 'Convite' AND a.acao = 'ACEITAR_CONVITE'
          AND a.depois->>'papel' = 'DONO'
          AND EXISTS (
            SELECT 1 FROM audit_logs convite
            WHERE convite."tenantId" = t.id AND convite."entidadeId" = a."entidadeId"
              AND convite.acao = 'CONVIDAR_NEGOCIO_PILOTO'
          )
      ) aceite ON TRUE
      WHERE aceite.instante IS NOT NULL OR NOT EXISTS (
        SELECT 1 FROM audit_logs a
        WHERE a."tenantId" = t.id AND a.acao = 'CONVIDAR_NEGOCIO_PILOTO'
      )
    ), atividade AS (
      SELECT c.*,
        EXISTS (SELECT 1 FROM pedidos p WHERE p."tenantId" = c.id
          AND p."createdAt" >= c.inicio AND p."createdAt" < c.inicio + interval '7 days') AS ativado,
        EXISTS (SELECT 1 FROM pedidos p WHERE p."tenantId" = c.id
          AND p."createdAt" >= c.inicio + interval '21 days' AND p."createdAt" < c.inicio + interval '28 days') AS retido,
        (SELECT MIN(a."createdAt") FROM audit_logs a WHERE a."tenantId" = c.id
          AND a.entidade = 'Cardapio' AND a.acao = 'PUBLICAR' AND a."createdAt" >= c.inicio) AS publicado
      FROM cadastros c
    ), cobertura AS (
      SELECT count(*)::int AS total, count(*) FILTER (WHERE "custoTotalCentavos" > 0)::int AS com_custo
      FROM produtos WHERE ativo
    )
    SELECT count(*)::int AS negocios,
      count(*) FILTER (WHERE inicio <= (now() AT TIME ZONE 'UTC') - interval '7 days')::int AS "elegiveisAtivacao",
      count(*) FILTER (WHERE ativado AND inicio <= (now() AT TIME ZONE 'UTC') - interval '7 days')::int AS ativados,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM publicado - inicio) / 60)::float AS "medianaMinutosAteCardapio",
      count(*) FILTER (WHERE inicio <= (now() AT TIME ZONE 'UTC') - interval '28 days')::int AS "elegiveisRetencao",
      count(*) FILTER (WHERE retido AND inicio <= (now() AT TIME ZONE 'UTC') - interval '28 days')::int AS retidos,
      (SELECT total FROM cobertura) AS "produtosAtivos",
      (SELECT com_custo FROM cobertura) AS "produtosComCusto"
    FROM atividade
  `
  return metricas!
}
