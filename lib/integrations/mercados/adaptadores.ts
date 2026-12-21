import { adaptadorPagueMenos } from "./pague-menos"
import { adaptadorSaoVicente } from "./sao-vicente"
import { adaptadorTenda } from "./tenda"
import type { AdaptadorMercado } from "./tipos"

export const ADAPTADORES_MERCADO: readonly AdaptadorMercado[] = [
  adaptadorPagueMenos,
  adaptadorSaoVicente,
  adaptadorTenda,
]
