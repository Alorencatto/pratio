import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { verificarSlug } from "@/lib/services/disponibilidade-de-slug"

/** RF-003: o endereço (slug) está livre? Usado enquanto o produtor digita no onboarding. */
export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const slug = (new URL(request.url).searchParams.get("slug") ?? "").trim().toLowerCase()
  return NextResponse.json(await verificarSlug(slug, contexto.tenantId))
})
