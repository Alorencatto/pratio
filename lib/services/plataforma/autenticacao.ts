import { conferirSenha, hashSenha, HASH_FALSO } from "@/lib/auth/senha"
import { criarSessao, revogarSessoesDoUsuario, type TokensDeSessao } from "@/lib/auth/sessao"
import { assinarTokenEmail, impressao, verificarTokenEmail } from "@/lib/auth/tokens"
import { ErroDeNegocio } from "@/lib/http/erros"
import { enviarEmail } from "@/lib/integrations/email"
import { emailRedefinicaoSenha } from "@/lib/integrations/email/modelos"
import { prisma } from "@/lib/prisma"

import { enviarVerificacaoDeEmail } from "./cadastro"

interface Origem {
  userAgent?: string | null
  ip?: string | null
}

const credenciaisInvalidas = () =>
  new ErroDeNegocio(401, "CREDENCIAIS_INVALIDAS", "E-mail ou senha incorretos.")
const linkInvalido = () =>
  new ErroDeNegocio(400, "LINK_INVALIDO", "Este link é inválido ou expirou. Peça um novo.")

/** RF-002: login. Mesma resposta e mesmo custo de tempo para e-mail inexistente, senha errada ou conta inativa. */
export async function entrar(email: string, senha: string, origem: Origem): Promise<TokensDeSessao> {
  const user = await prisma.user.findUnique({ where: { email } })
  const senhaConfere = await conferirSenha(senha, user?.passwordHash ?? HASH_FALSO)
  if (!user || !senhaConfere || !user.ativo) throw credenciaisInvalidas()
  return criarSessao(user, origem)
}

/** Sempre conclui sem revelar se o e-mail existe. Falha de envio não vaza para quem pediu. */
export async function solicitarRedefinicaoDeSenha(email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !user.ativo) return
  try {
    const token = await assinarTokenEmail("redefinir-senha", user.id, impressao(user.passwordHash))
    await enviarEmail(emailRedefinicaoSenha(user.email, user.nome, token))
  } catch (erro) {
    console.warn("Falha ao enviar e-mail de redefinição", erro instanceof Error ? erro.name : "desconhecido")
  }
}

/** O token carrega a impressão do hash atual: depois de usado (senha trocada), deixa de valer. */
export async function redefinirSenha(token: string, senhaNova: string): Promise<void> {
  const claims = await verificarTokenEmail("redefinir-senha", token)
  if (!claims) throw linkInvalido()
  const user = await prisma.user.findUnique({ where: { id: claims.userId } })
  if (!user || !user.ativo || impressao(user.passwordHash) !== claims.fingerprint) throw linkInvalido()

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashSenha(senhaNova), emailVerifiedAt: user.emailVerifiedAt ?? new Date() },
  })
  await revogarSessoesDoUsuario(user.id)
}

/** Troca de senha com sessão ativa: exige a senha atual e encerra as outras sessões. */
export async function trocarSenha(
  userId: string,
  sessaoAtualId: string,
  senhaAtual: string,
  senhaNova: string,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user || !(await conferirSenha(senhaAtual, user.passwordHash))) {
    throw new ErroDeNegocio(400, "SENHA_ATUAL_INCORRETA", "A senha atual está incorreta.")
  }
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashSenha(senhaNova) } })
  await prisma.sessao.updateMany({
    where: { userId, revokedAt: null, id: { not: sessaoAtualId } },
    data: { revokedAt: new Date() },
  })
}

/** Confirmar duas vezes é inofensivo. O token vale só enquanto o e-mail da conta for o mesmo. */
export async function verificarEmail(token: string): Promise<void> {
  const claims = await verificarTokenEmail("verificar-email", token)
  if (!claims) throw linkInvalido()
  const user = await prisma.user.findUnique({ where: { id: claims.userId } })
  if (!user || impressao(user.email) !== claims.fingerprint) throw linkInvalido()
  if (!user.emailVerifiedAt) {
    await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } })
  }
}

export async function reenviarVerificacaoDeEmail(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user || user.emailVerifiedAt) return
  await enviarVerificacaoDeEmail(user)
}
