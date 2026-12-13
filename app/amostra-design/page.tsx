import { fraunces } from "./fonte"
import "./amostra.css"
import { Comparacao } from "./comparacao"

export const metadata = {
  title: "Amostra do design Pratio",
  robots: { index: false, follow: false },
}

export default function AmostraDesign() {
  return (
    <main className={`amostra-design ${fraunces.variable}`}>
      <h1>Hoje e Produção</h1>
      <Comparacao />
    </main>
  )
}
