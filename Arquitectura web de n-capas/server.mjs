// GUIA DE EXPOSICION: servidor de WEB SOCKETS.
// Mantiene clientes conectados y distribuye cambios del catalogo en tiempo real.
import { createServer } from 'node:http'
import next from 'next'
import { WebSocket, WebSocketServer } from 'ws'

const port = Number.parseInt(process.env.PORT || '3000', 10)
const dev = !process.argv.includes('--production')

const server = createServer()
const app = next({ dev, hostname: 'localhost', port, httpServer: server })
const handle = app.getRequestHandler()
const sockets = new WebSocketServer({ noServer: true })

function broadcast(message, except) {
  const payload = JSON.stringify(message)
  for (const client of sockets.clients) {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(payload)
    }
  }
}

function broadcastPresence() {
  broadcast({ type: 'presence', connectedClients: sockets.clients.size })
}

sockets.on('connection', (socket) => {
  socket.send(JSON.stringify({ type: 'connected', connectedClients: sockets.clients.size }))
  broadcastPresence()

  socket.on('message', (rawMessage) => {
    try {
      const message = JSON.parse(rawMessage.toString())
      if (message.type !== 'catalog:changed') return

      broadcast({
        type: 'catalog:changed',
        action: message.action === 'deleted' ? 'deleted' : 'created',
        productName: String(message.productName || 'Producto'),
        occurredAt: new Date().toISOString(),
      }, socket)
    } catch {
      socket.send(JSON.stringify({ type: 'error', message: 'Mensaje WebSocket inválido' }))
    }
  })

  socket.on('close', broadcastPresence)
})

server.on('upgrade', (request, socket, head) => {
  const pathname = new URL(request.url || '/', `http://${request.headers.host}`).pathname
  if (pathname !== '/ws') return

  sockets.handleUpgrade(request, socket, head, (webSocket) => {
    sockets.emit('connection', webSocket, request)
  })
})

await app.prepare()
server.on('request', (request, response) => handle(request, response))
server.listen(port, () => {
  console.log(`> Tienda N-Capas con WebSocket en http://localhost:${port}`)
})
