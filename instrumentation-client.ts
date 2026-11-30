import * as Sentry from "@sentry/nextjs"

import { OPCOES_SENTRY_COMUNS } from "@/lib/observabilidade/sentry-opcoes"

Sentry.init({ ...OPCOES_SENTRY_COMUNS, dsn: process.env.NEXT_PUBLIC_SENTRY_DSN })

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
