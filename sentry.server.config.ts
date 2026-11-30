import * as Sentry from "@sentry/nextjs"

import { OPCOES_SENTRY_COMUNS } from "@/lib/observabilidade/sentry-opcoes"

// Sem DSN (desenvolvimento local, CI), o SDK fica inerte.
Sentry.init({ ...OPCOES_SENTRY_COMUNS, dsn: process.env.SENTRY_DSN })
