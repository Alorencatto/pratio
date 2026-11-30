import "server-only"

import { cookies } from "next/headers"

import { COOKIE_MENU_RECOLHIDO } from "./navegacao"

/** Dinâmico: só chamar dentro de <Suspense>, junto da leitura da sessão. */
export async function menuLateralRecolhido(): Promise<boolean> {
  return (await cookies()).get(COOKIE_MENU_RECOLHIDO)?.value === "1"
}
