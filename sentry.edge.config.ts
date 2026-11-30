import * as Sentry from "@sentry/nextjs"

import { OPCOES_SENTRY_COMUNS } from "@/lib/observabilidade/sentry-opcoes"

Sentry.init({ ...OPCOES_SENTRY_COMUNS, dsn: process.env.SENTRY_DSN })
