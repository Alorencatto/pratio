import { redirect } from "next/navigation"

/** A raiz leva ao painel; `proxy.ts` e o layout do app mandam para o login se não houver sessão. */
export default function RaizPage() {
  redirect("/hoje")
}
