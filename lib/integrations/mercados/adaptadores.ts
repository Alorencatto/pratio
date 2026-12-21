import { adaptadorDelta } from "./delta"
import { adaptadorMaxAtacadista } from "./max-atacadista"
import { adaptadorPagueMenos } from "./pague-menos"
import { adaptadorSaoVicente } from "./sao-vicente"
import { adaptadorSonda } from "./sonda"
import { adaptadorTenda } from "./tenda"
import type { AdaptadorMercado } from "./tipos"

export const ADAPTADORES_MERCADO: readonly AdaptadorMercado[] = [
  adaptadorPagueMenos,
  adaptadorSaoVicente,
  adaptadorTenda,
  adaptadorSonda,
  adaptadorMaxAtacadista,
  adaptadorDelta,
]
