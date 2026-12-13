import { fraunces } from "../fonte"
import { Button } from "@/components/ui/button"

import { pedidos, producao } from "../conteudo"
import "../amostra.css"

export const metadata = { robots: { index: false, follow: false } }

export default function AmostraShadcn() {
  return (
    <main id="escuro" className={`amostra-painel amostra-shadcn ${fraunces.variable}`}>
      <header>
        <h1>Hoje</h1>
        <p>Bom dia, Cozinha Demo</p>
      </header>
      <aside className="amostra-aviso">
        <h2>Precisa de você</h2>
        <p>1 pedido aguarda confirmação.</p>
      </aside>
      <section className="amostra-cartao">
        <h2>Entregas de hoje</h2>
        <ul>
          {pedidos.map(({ nome, item, horario }) => (
            <li key={nome}>{horario} · {nome} · {item}</li>
          ))}
        </ul>
      </section>
      <section className="amostra-cartao">
        <h2>Produção</h2>
        <ul>
          {producao.map(({ nome, quantidade }) => <li key={nome}>{nome} · {quantidade}</li>)}
        </ul>
        <Button className="amostra-acao" aria-disabled="true">
          Ver produção
        </Button>
        <p>2 itens no plano de hoje</p>
      </section>
    </main>
  )
}
