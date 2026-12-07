'use client'

// GUIA DE EXPOSICION: cliente de WEB SOCKETS.
// Conecta el navegador, recibe cambios remotos y notifica cambios locales.

import { useCallback, useEffect, useRef, useState } from 'react'

export type CatalogAction = 'created' | 'deleted'
export type SocketStatus = 'connecting' | 'connected' | 'disconnected'

interface CatalogEvent {
  action: CatalogAction
  productName: string
  occurredAt: string
}

export function useCatalogSocket(onCatalogChanged: (event: CatalogEvent) => void) {
  const socketRef = useRef<WebSocket | null>(null)
  const callbackRef = useRef(onCatalogChanged)
  const [status, setStatus] = useState<SocketStatus>('connecting')
  const [connectedClients, setConnectedClients] = useState(0)
  const [lastEvent, setLastEvent] = useState<CatalogEvent | null>(null)

  useEffect(() => {
    callbackRef.current = onCatalogChanged
  }, [onCatalogChanged])

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = new WebSocket(`${protocol}//${window.location.host}/ws`)
    socketRef.current = socket

    socket.addEventListener('open', () => setStatus('connected'))
    socket.addEventListener('close', () => {
      setStatus('disconnected')
      setConnectedClients(0)
    })
    socket.addEventListener('error', () => setStatus('disconnected'))
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      if (message.type === 'connected' || message.type === 'presence') {
        setConnectedClients(Number(message.connectedClients) || 0)
      }
      if (message.type === 'catalog:changed') {
        const catalogEvent: CatalogEvent = {
          action: message.action,
          productName: message.productName,
          occurredAt: message.occurredAt,
        }
        setLastEvent(catalogEvent)
        callbackRef.current(catalogEvent)
      }
    })

    return () => {
      socket.close()
      socketRef.current = null
    }
  }, [])

  const notifyCatalogChanged = useCallback((action: CatalogAction, productName: string) => {
    if (socketRef.current?.readyState !== WebSocket.OPEN) return
    socketRef.current.send(JSON.stringify({ type: 'catalog:changed', action, productName }))
  }, [])

  return { status, connectedClients, lastEvent, notifyCatalogChanged }
}
