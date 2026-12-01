import { expect, test } from "@playwright/test"
import { cadastrarPelaTela, criarProdutoParaPedido } from "./ajudantes"

test("RF-008: Cozinha convidada vê produção sem custo e não administra a equipe", async ({ page, browser }) => {
  const dono = await cadastrarPelaTela(page)
  const produto = await criarProdutoParaPedido(dono.email)
  const origem = new URL(page.url()).origin
  const headers = { Origin: origem }
  const email = `cozinha-${Date.now()}@exemplo.com`
  const resposta = await page.request.post("/api/v1/equipe/convites", { headers, data: { email, papel: "COZINHA" } })
  expect(resposta.ok(), await resposta.text()).toBe(true)
  const { token } = await resposta.json()
  const convidado = await browser.newContext({ baseURL: origem })
  try {
    const cadastro = await convidado.request.post("/api/auth/cadastro", {
      headers, data: { nome: "Pessoa da cozinha", nomeNegocio: "Negócio do convite", email, senha: "senha-segura-123", aceiteTermos: true, conviteToken: token },
    })
    expect(cadastro.ok(), await cadastro.text()).toBe(true)
    const catalogo = await convidado.request.get(`/api/v1/produtos/${produto.id}`)
    expect(catalogo.ok(), await catalogo.text()).toBe(true)
    expect(await catalogo.json()).toMatchObject({ id: produto.id, custoTotalCentavos: null })
    expect((await convidado.request.get("/api/v1/producao?de=2026-12-01")).status()).toBe(200)
    expect((await convidado.request.get("/api/v1/equipe")).status()).toBe(403)
    expect((await convidado.request.post("/api/v1/insumos", { headers, data: {} })).status()).toBe(403)
    const equipe = await (await page.request.get("/api/v1/equipe")).json()
    const membro = equipe.membros.find((m: { email: string }) => m.email === email)
    const remover = await page.request.patch(`/api/v1/equipe/${membro.id}`, { headers, data: { ativo: false } })
    expect(remover.ok(), await remover.text()).toBe(true)
    expect((await convidado.request.get("/api/v1/producao?de=2026-12-01")).status()).toBe(403)
  } finally {
    await convidado.close()
  }
})
