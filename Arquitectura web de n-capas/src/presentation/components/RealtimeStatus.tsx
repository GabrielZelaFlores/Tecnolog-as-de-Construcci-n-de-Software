'use client'

// Muestra la conexion, los clientes activos y el ultimo cambio recibido.

import { Radio, Users } from 'lucide-react'
import type { SocketStatus } from '@/hooks/useCatalogSocket'
import { useI18n } from '@/i18n/I18nProvider'

interface RealtimeStatusProps {
  status: SocketStatus
  connectedClients: number
  lastEvent: { action: 'created' | 'deleted'; productName: string } | null
}

export function RealtimeStatus({ status, connectedClients, lastEvent }: RealtimeStatusProps) {
  const { t } = useI18n()
  const connected = status === 'connected'

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className={`relative flex h-10 w-10 items-center justify-center rounded-full ${connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
          {connected && <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-300 opacity-30" />}
          <Radio className="relative h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-semibold">{t('realtimeTitle')}</p>
          <p className="text-sm text-muted-foreground">
            {connected ? t('realtimeConnected') : status === 'connecting' ? t('realtimeConnecting') : t('realtimeDisconnected')}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <Users className="h-4 w-4" aria-hidden="true" />
          {connectedClients} {t('clientsConnected')}
        </span>
        {lastEvent && (
          <span className="font-medium text-emerald-700" role="status">
            {lastEvent.action === 'created' ? t('remoteCreated') : t('remoteDeleted')}: {lastEvent.productName}
          </span>
        )}
      </div>
    </div>
  )
}
