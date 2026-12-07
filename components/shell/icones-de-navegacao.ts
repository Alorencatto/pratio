import {
  Banknote,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChefHat,
  ClipboardList,
  CookingPot,
  CreditCard,
  Package,
  Receipt,
  Rocket,
  Settings,
  Truck,
  Users,
  Wheat,
  type LucideIcon,
} from "lucide-react"

import type { NomeDoIconeDeNavegacao } from "./navegacao"

/** Ícones exibidos quando o menu lateral está recolhido (só ícone). */
export const ICONES_DE_NAVEGACAO: Record<NomeDoIconeDeNavegacao, LucideIcon> = {
  hoje: CalendarCheck,
  pedidos: ClipboardList,
  agenda: CalendarDays,
  producao: CookingPot,
  entregas: Truck,
  cardapios: BookOpen,
  produtos: Package,
  receitas: ChefHat,
  insumos: Wheat,
  fornecedores: Building2,
  estoque: Package,
  financeiro: Banknote,
  custosIndiretos: Receipt,
  assinatura: CreditCard,
  clientes: Users,
  onboarding: Rocket,
  configuracoes: Settings,
  equipe: Users,
  negocios: Building2,
}
