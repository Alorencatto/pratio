import { env } from "@/lib/config/env"

import type { Email } from "./index"

function link(caminho: string, token: string): string {
  return `${env().APP_URL}${caminho}?token=${encodeURIComponent(token)}`
}

export function emailVerificacao(para: string, nome: string, token: string): Email {
  const url = link("/verificar-email", token)
  return {
    para,
    assunto: "Confirme seu e-mail no Pratio",
    texto: `Olá, ${nome}!\n\nConfirme seu e-mail para ativar sua conta no Pratio:\n${url}\n\nO link vale por 24 horas. Se não foi você, ignore esta mensagem.`,
  }
}

export function emailRedefinicaoSenha(para: string, nome: string, token: string): Email {
  const url = link("/redefinir-senha", token)
  return {
    para,
    assunto: "Redefinir sua senha no Pratio",
    texto: `Olá, ${nome}!\n\nPara criar uma nova senha, acesse:\n${url}\n\nO link vale por 1 hora e só pode ser usado uma vez. Se não foi você, ignore esta mensagem: sua senha continua a mesma.`,
  }
}

export function emailConvitePiloto(para: string, nomeNegocio: string, token: string): Email {
  const url = link("/convite", token)
  return {
    para,
    assunto: `Convite para o piloto do Pratio — ${nomeNegocio}`,
    texto: `Olá!\n\nVocê foi convidado para testar o Pratio com o negócio "${nomeNegocio}" em plano de cortesia do piloto.\n\nAcesse o link abaixo para definir sua senha e entrar no painel:\n${url}\n\nO convite vale por 7 dias.`,
  }
}
