import { z } from "zod"

const email = z
  .string({ error: "Informe o e-mail." })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Informe um e-mail válido." }))

/** Política mínima (seção 8.3): 10+ caracteres, com letra e número. Sem composição obrigatória de símbolos. */
const senhaNova = z
  .string({ error: "Informe a senha." })
  .min(10, "A senha precisa ter ao menos 10 caracteres.")
  .max(128, "A senha pode ter no máximo 128 caracteres.")
  .regex(/[A-Za-z]/, "A senha precisa ter ao menos uma letra.")
  .regex(/\d/, "A senha precisa ter ao menos um número.")

export const esquemaCadastro = z.object({
  nomeNegocio: z.string({ error: "Informe o nome do negócio." }).trim().min(2, "Informe o nome do negócio.").max(80),
  nome: z.string({ error: "Informe seu nome." }).trim().min(2, "Informe seu nome.").max(80),
  email,
  senha: senhaNova,
  aceiteTermos: z.literal(true, { error: "É preciso aceitar os termos para continuar." }),
  conviteToken: z.string().min(20, "Link de convite inválido.").optional(),
})

export const esquemaLogin = z.object({
  email,
  senha: z.string({ error: "Informe a senha." }).min(1, "Informe a senha.").max(128),
})

export const esquemaEsqueciSenha = z.object({ email })

export const esquemaRedefinirSenha = z.object({
  token: z.string().min(10, "Link inválido."),
  senha: senhaNova,
})

export const esquemaVerificarEmail = z.object({ token: z.string().min(10, "Link inválido.") })

export type DadosCadastro = z.infer<typeof esquemaCadastro>
export type DadosLogin = z.infer<typeof esquemaLogin>

export const esquemaTrocarSenha = z.object({
  senhaAtual: z.string({ error: "Informe a senha atual." }).min(1, "Informe a senha atual.").max(128),
  senhaNova,
})
