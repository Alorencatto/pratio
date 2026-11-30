import {
  BookOpen,
  Building2,
  CalendarCheck,
  ChefHat,
  ClipboardList,
  Package,
  Rocket,
  Settings,
  Users,
  Wheat,
  type LucideIcon,
} from "lucide-react"

import type { NomeDoIconeDeNavegacao } from "./navegacao"

/** Ícones exibidos quando o menu lateral está recolhido (só ícone). */
export const ICONES_DE_NAVEGACAO: Record<NomeDoIconeDeNavegacao, LucideIcon> = {
  hoje: CalendarCheck,
  pedidos: ClipboardList,
  cardapios: BookOpen,
  produtos: Package,
  receitas: ChefHat,
  insumos: Wheat,
  clientes: Users,
  onboarding: Rocket,
  configuracoes: Settings,
  negocios: Building2,
}
