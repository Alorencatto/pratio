import { expect, test } from "@playwright/test"

import {
  cadastrarPelaTela,
  entrarPelaTela,
  garantirNavegacaoVisivel,
  linkDoUltimoEmail,
  novoUsuario,
  prepararPlanoDoPiloto,
  sairPelaTela,
  SENHA,
  tornarSuperAdmin,
} from "./ajudantes"

test.describe("RF-001 cadastro", () => {
  test("cria a conta, abre o painel vazio com navegação e guarda a sessão só em cookies httpOnly", async ({ page, context }) => {
    const u = await cadastrarPelaTela(page)
    await expect(page.getByRole("heading", { name: "Hoje", level: 1 })).toBeVisible()
    await expect(page.getByRole("link", { name: new RegExp(u.nomeNegocio) })).toBeVisible()
    await garantirNavegacaoVisivel(page)
    await expect(page.getByRole("link", { name: "Hoje" }).first()).toBeVisible()

    const cookies = await context.cookies()
    const acesso = cookies.find((c) => c.name === "pratio_acesso")
    const refresh = cookies.find((c) => c.name === "pratio_refresh")
    expect(acesso?.httpOnly).toBe(true)
    expect(refresh?.httpOnly).toBe(true)
    expect(refresh?.path).toBe("/api/auth")
    expect(acesso?.sameSite).toBe("Lax")
    expect(await page.evaluate(() => document.cookie)).not.toContain("pratio_")
  })

  test("valida os campos em português e recusa e-mail repetido", async ({ page, browser }) => {
    await page.goto("/cadastro")
    await page.getByRole("button", { name: "Criar conta" }).click()
    await expect(page.getByText("Informe o nome do negócio.", { exact: true })).toBeVisible()
    await expect(page.getByText("É preciso aceitar os termos para continuar.", { exact: true })).toBeVisible()

    const u = novoUsuario()
    const primeira = await browser.newContext()
    await cadastrarPelaTela(await primeira.newPage(), u)
    await primeira.close()

    await page.goto("/cadastro")
    await page.getByLabel("Nome do negócio").fill("Outro Negócio")
    await page.getByLabel("Seu nome").fill("Outra Pessoa")
    await page.getByLabel("E-mail").fill(u.email)
    await page.getByLabel("Senha", { exact: true }).fill(u.senha)
    await page.getByRole("checkbox", { name: /aceito os termos/ }).check()
    await page.getByRole("button", { name: "Criar conta" }).click()
    await expect(page.getByText("Este e-mail já está cadastrado")).toBeVisible()
  })

  test("o e-mail de confirmação chega e o link confirma a conta", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await expect(page.getByText("Confirme seu e-mail")).toBeVisible()
    const link = await linkDoUltimoEmail(u.email, "/verificar-email")
    await page.goto(link)
    await expect(page.getByText("E-mail confirmado")).toBeVisible()
    await page.goto("/hoje")
    await expect(page.getByText("Confirme seu e-mail")).toHaveCount(0)
  })
})

test.describe("RF-002 login, logout e proteção de rotas", () => {
  test("sair encerra a sessão e login com a mesma conta volta ao painel", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await sairPelaTela(page, u.nome)

    await page.goto("/hoje")
    await expect(page).toHaveURL(/\/login\?destino=%2Fhoje$/)

    await entrarPelaTela(page, u.email, u.senha)
    await expect(page).toHaveURL(/\/hoje$/)
  })

  test("senha errada e e-mail inexistente mostram a mesma mensagem", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await page.context().clearCookies()
    await page.goto("/login")
    await entrarPelaTela(page, u.email, "senha-errada-123")
    await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible()
    await page.reload()
    await entrarPelaTela(page, "ninguem@teste.local", "qualquer-senha-123")
    await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible()
  })

  test("sem sessão o painel manda ao login e o destino é respeitado depois de entrar", async ({ page, browser }) => {
    const u = novoUsuario()
    const ctx = await browser.newContext()
    await cadastrarPelaTela(await ctx.newPage(), u)
    await ctx.close()

    await page.goto("/hoje")
    await expect(page).toHaveURL(/\/login\?destino=%2Fhoje$/)
    await entrarPelaTela(page, u.email, u.senha)
    await expect(page).toHaveURL(/\/hoje$/)
  })

  test("renovação silenciosa: sem o access token, o refresh mantém a pessoa logada", async ({ page, context }) => {
    await cadastrarPelaTela(page)
    const antes = (await context.cookies()).find((c) => c.name === "pratio_refresh")?.value
    await context.clearCookies({ name: "pratio_acesso" })
    await page.goto("/hoje")
    await expect(page).toHaveURL(/\/hoje$/)
    await expect(page.getByRole("heading", { name: "Hoje", level: 1 })).toBeVisible()
    const depois = (await context.cookies()).find((c) => c.name === "pratio_refresh")?.value
    expect(depois).toBeTruthy()
    expect(depois).not.toBe(antes) // o refresh foi rotacionado
  })

  test("renovação no cliente: mutação após expiração do access token renova a sessão sem perder a tela", async ({ page, context }) => {
    await cadastrarPelaTela(page)
    await page.goto("/configuracoes")
    const celular = (page.viewportSize()?.width ?? 1280) <= 768
    if (celular) await page.getByRole("button", { name: "Voltar" }).click()
    await page.getByText("Negócio", { exact: true }).first().click()
    await page.getByLabel("Sobre o negócio").fill("Sessão renovada automaticamente.")

    // Simula expiração do token de acesso mantendo o cookie de refresh intacto.
    await context.clearCookies({ name: "pratio_acesso" })
    await page.getByRole("button", { name: "Salvar alterações" }).click()

    await expect(page.getByText("Alterações salvas").first()).toBeVisible()
    await expect(page).toHaveURL(/\/configuracoes$/)
  })

  test("destino malicioso no login não vira redirecionamento aberto", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await page.context().clearCookies()
    await page.goto("/login?destino=https%3A%2F%2Fevil.com")
    await entrarPelaTela(page, u.email, u.senha)
    await expect(page).toHaveURL(/localhost:\d+\/hoje$/)
  })

  test("a API recusa mutação com Origin de outro site (CSRF) e sem sessão", async ({ request }) => {
    const r = await request.post("/api/auth/login", {
      headers: { origin: "https://evil.com" },
      data: { email: "a@b.co", senha: "x" },
    })
    expect(r.status()).toBe(403)
    expect(await r.json()).toMatchObject({ code: "ORIGEM_INVALIDA" })

    const origem = new URL(r.url()).origin
    const semSessao = await request.post("/api/auth/trocar-senha", {
      headers: { origin: origem },
      data: { senhaAtual: "x", senhaNova: "senha-nova-123456" },
    })
    expect(semSessao.status()).toBe(401)
    expect(await semSessao.json()).toMatchObject({ code: "NAO_AUTENTICADO", error: expect.any(String) })
  })

  test("recuperação de senha: link por e-mail troca a senha e só vale uma vez", async ({ page, browser }) => {
    const u = novoUsuario()
    const ctx = await browser.newContext()
    await cadastrarPelaTela(await ctx.newPage(), u)
    await ctx.close()

    await page.goto("/esqueci-senha")
    await page.getByLabel("E-mail").fill(u.email)
    await page.getByRole("button", { name: "Enviar link" }).click()
    await expect(page.getByText("Verifique seu e-mail")).toBeVisible()

    const link = await linkDoUltimoEmail(u.email, "/redefinir-senha")
    await page.goto(link)
    await page.getByLabel("Nova senha").fill("senha-renovada-456")
    await page.getByRole("button", { name: "Salvar nova senha" }).click()
    await expect(page.getByText("Senha alterada")).toBeVisible()

    await page.goto("/login")
    await entrarPelaTela(page, u.email, SENHA)
    await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible()
    await page.reload()
    await entrarPelaTela(page, u.email, "senha-renovada-456")
    await expect(page).toHaveURL(/\/hoje$/)

    // O mesmo link não funciona uma segunda vez.
    await page.goto(link)
    await page.getByLabel("Nova senha").fill("outra-senha-qualquer-789")
    await page.getByRole("button", { name: "Salvar nova senha" }).click()
    await expect(page.getByText("Este link é inválido ou expirou")).toBeVisible()
  })

  test("esqueci-senha responde igual para e-mail inexistente", async ({ page }) => {
    await page.goto("/esqueci-senha")
    await page.getByLabel("E-mail").fill("ninguem-existe@teste.local")
    await page.getByRole("button", { name: "Enviar link" }).click()
    await expect(page.getByText("Verifique seu e-mail")).toBeVisible()
  })
})

test.describe("RF-010 backoffice mínimo", () => {
  test("só a equipe da plataforma vê /admin e a lista inclui o negócio criado", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await page.goto("/admin")
    await expect(page).toHaveURL(/\/hoje$/) // dono comum é mandado de volta ao painel

    await tornarSuperAdmin(u.email)
    await sairPelaTela(page, u.nome)
    await entrarPelaTela(page, u.email, u.senha)
    await expect(page).toHaveURL(/\/hoje$/)
    await page.goto("/admin")
    await expect(page.getByRole("heading", { name: "Negócios", level: 1 })).toBeVisible()
    await expect(page.getByRole("cell", { name: u.nomeNegocio })).toBeVisible()
  })
})

test("RF-010: convida um negócio e inicia e encerra suporte auditado", async ({ page }) => {
  const operador = await cadastrarPelaTela(page)
  await prepararPlanoDoPiloto()
  await tornarSuperAdmin(operador.email)
  await page.goto("/admin")
  const convidada = novoUsuario()
  await page.getByLabel("Nome do negócio", { exact: true }).fill(convidada.nomeNegocio)
  await page.getByLabel("E-mail do dono").fill(convidada.email)
  const convite = page.waitForResponse((resposta) => resposta.url().endsWith("/api/v1/plataforma/piloto") && resposta.request().method() === "POST")
  await page.getByRole("button", { name: "Gerar convite do piloto" }).click()
  await expect(page.getByLabel("Link do convite")).toHaveValue(/\/convites\//)
  await expect(page.getByRole("cell", { name: convidada.nomeNegocio })).toBeVisible()
  await page.getByRole("combobox", { name: "Negócio do piloto" }).click()
  await page.getByRole("option", { name: new RegExp(convidada.nomeNegocio) }).click()
  const { tenantId } = await (await convite).json() as { tenantId: string }
  const registro = await page.request.patch(`/api/v1/plataforma/piloto/${tenantId}`, {
    headers: { Origin: new URL(page.url()).origin },
    data: { acao: "pagamento", valorCentavos: 3990, data: "2026-12-02", referencia: "Pix de teste do piloto" },
  })
  expect(registro.ok()).toBe(true)
  await page.getByRole("button", { name: "Consultar Pix registrados" }).click()
  await expect(page.getByRole("cell", { name: "Pix de teste do piloto", exact: true })).toBeVisible()
  await page.getByLabel("Motivo do suporte").fill("Verificar o catálogo do piloto")
  await page.getByRole("button", { name: "Iniciar suporte por 30 minutos" }).click()
  await expect(page).toHaveURL(/\/hoje$/)
  await expect(page.getByText(`Sessão de suporte em ${convidada.nomeNegocio}`, { exact: true }).first()).toBeVisible()
  const tentativa = await page.request.post("/api/v1/insumos", {
    headers: { Origin: new URL(page.url()).origin }, data: {},
  })
  expect(tentativa.status()).toBe(403)
  expect(await tentativa.json()).toMatchObject({ code: "SUPORTE_SOMENTE_LEITURA" })
  await page.getByRole("button", { name: "Encerrar suporte" }).click()
  await expect(page).toHaveURL(/\/admin$/)
})

test.describe("banner de confirmação de e-mail", () => {
  test("Reenviar e-mail envia de novo a confirmação e troca o aviso", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await expect(page.getByText("Confirme seu e-mail")).toBeVisible()

    const resposta = page.waitForResponse((r) => r.url().endsWith("/api/auth/reenviar-verificacao") && r.request().method() === "POST")
    await page.getByRole("button", { name: "Reenviar e-mail" }).click()
    expect((await resposta).status()).toBeLessThan(400)

    await expect(page.getByText("Enviamos um novo e-mail de confirmação").first()).toBeVisible()
    await expect(page.getByRole("button", { name: "Reenviar e-mail" })).toHaveCount(0)
    expect(await linkDoUltimoEmail(u.email, "/verificar-email")).toContain("/verificar-email")
  })
})

test("RF-006: negócio recém-cadastrado vê a validade do trial", async ({ page }) => {
  await cadastrarPelaTela(page)
  await page.goto("/assinatura")
  await expect(page.getByRole("heading", { name: "Assinatura", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Teste dos recursos Pro" })).toBeVisible()
  await expect(page.getByText(/Seu teste termina em/).first()).toBeVisible()
})
