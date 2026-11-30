import bcrypt from "bcryptjs"

/** Custo do bcrypt. Em teste usamos o mínimo para a suíte ser rápida. */
const CUSTO = process.env.NODE_ENV === "test" ? 4 : 12

export function hashSenha(senha: string): Promise<string> {
  return bcrypt.hash(senha, CUSTO)
}

export function conferirSenha(senha: string, hash: string): Promise<boolean> {
  return bcrypt.compare(senha, hash)
}

/** Hash fixo para gastar o mesmo tempo quando o e-mail não existe (evita enumeração por tempo). */
export const HASH_FALSO = bcrypt.hashSync("senha-falsa-para-igualar-tempo", CUSTO)
