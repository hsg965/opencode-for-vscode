"use client"

import { useCallback, useEffect, useRef } from "react"

type MessageHandler = (data: any) => void

export function useOpencodeClient() {
  const handlersRef = useRef<Map<string, Set<MessageHandler>>>(new Map())

  const postMessage = useCallback((type: string, payload?: Record<string, any>) => {
    const vscode = (window as any).acquireVsCodeApi?.()
    if (vscode) {
      vscode.postMessage({ type, ...(payload || {}) })
    }
  }, [])

  const onMessage = useCallback(
    (type: string, handler: MessageHandler): (() => void) => {
      if (!handlersRef.current.has(type)) {
        handlersRef.current.set(type, new Set())
      }
      handlersRef.current.get(type)!.add(handler)
      return () => {
        handlersRef.current.get(type)?.delete(handler)
      }
    },
    [],
  )

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      const message = event.data
      if (message && message.type) {
        const handlers = handlersRef.current.get(message.type)
        if (handlers) {
          handlers.forEach((handler) => handler(message))
        }
      }
    }
    window.addEventListener("message", listener)
    return () => window.removeEventListener("message", listener)
  }, [])

  return { postMessage, onMessage }
}

let vscodeApi: any = null

export function getVscodeApi() {
  if (!vscodeApi) {
    vscodeApi = (window as any).acquireVsCodeApi?.()
  }
  return vscodeApi
}
