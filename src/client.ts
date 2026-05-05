import { createOpencode, createOpencodeClient, type OpencodeClient } from "@opencode-ai/sdk"
import * as vscode from "vscode"
import * as path from "path"
import type { Config } from "@opencode-ai/sdk"

let client: OpencodeClient | null = null
let server: { url: string; close: () => Promise<void> } | null = null
let eventSource: EventSource | null = null
let eventListeners: Array<(event: any) => void> = []

function getWorkspaceDir(): string {
  const folders = vscode.workspace.workspaceFolders
  if (folders && folders.length > 0) {
    return folders[0].uri.fsPath
  }
  return process.cwd()
}

async function retry<T>(fn: () => Promise<T>, retries: number = 20, delay: number = 200): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn()
    } catch {
      if (i < retries - 1) {
        await new Promise((r) => setTimeout(r, delay))
      }
    }
  }
  throw new Error("Server not ready after retries")
}

export async function startServer(): Promise<OpencodeClient> {
  if (client) return client

  const config = vscode.workspace.getConfiguration("opencode")
  const apiKeys = config.get<Record<string, string>>("apiKeys") || {}
  const model = config.get<string>("model") || ""
  const provider = config.get<string>("provider") || ""
  const directory = getWorkspaceDir()

  const sdkConfig: any = {}
  if (model) sdkConfig.model = model

  const result = await createOpencode({
    directory,
    config: {
      ...sdkConfig,
      theme: config.get<string>("theme") || "opencode",
    },
  })

  server = result.server
  client = result.client

  for (const [providerID, key] of Object.entries(apiKeys)) {
    if (key) {
      try {
        await client.auth.set({
          // @ts-ignore
          path: { id: providerID },
          body: { type: "api", key },
        })
      } catch (e) {
        console.error(`Failed to set auth for ${providerID}:`, e)
      }
    }
  }

  return client
}

export async function getClient(): Promise<OpencodeClient> {
  if (!client) {
    return startServer()
  }
  return client
}

export function getServerUrl(): string | null {
  return server?.url ?? null
}

export async function stopServer(): Promise<void> {
  if (eventSource) {
    eventSource.close()
    eventSource = null
  }
  eventListeners = []
  client = null
  if (server) {
    await server.close()
    server = null
  }
}

export function subscribeEvents(callback: (event: any) => void): () => void {
  eventListeners.push(callback)

  if (!eventSource && server) {
    const url = `${server.url}/event`
    eventSource = new EventSource(url)
    eventSource.onmessage = (msg) => {
      try {
        const event = JSON.parse(msg.data)
        for (const listener of eventListeners) {
          listener(event)
        }
      } catch {}
    }
    eventSource.onerror = () => {
      eventSource?.close()
      eventSource = null
    }
  }

  return () => {
    eventListeners = eventListeners.filter((l) => l !== callback)
    if (eventListeners.length === 0 && eventSource) {
      eventSource.close()
      eventSource = null
    }
  }
}
