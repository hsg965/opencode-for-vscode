"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useOpencodeClient } from "./useOpencodeClient"
import type { ChatMessage } from "../types"

export function useMessages(sessionId: string | null) {
  const { postMessage, onMessage } = useOpencodeClient()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const unsub = onMessage("messages", (msg) => {
      if (msg.sessionId === sessionId) {
        setMessages(msg.messages || [])
      }
    })
    return unsub
  }, [onMessage, sessionId])

  useEffect(() => {
    const unsub = onMessage("messageResponse", (msg) => {
      setIsLoading(false)
      if (sessionId) {
        postMessage("switchSession", { sessionId })
      }
    })
    return unsub
  }, [onMessage, postMessage, sessionId])

  useEffect(() => {
    if (sessionId) {
      setMessages([])
      postMessage("switchSession", { sessionId })
    }
  }, [sessionId, postMessage])

  const sendPrompt = useCallback(
    (text: string, selectedFiles?: { relativePath: string; lineStart?: number; lineEnd?: number }[], model?: { providerID: string; modelID: string }) => {
      setIsLoading(true)
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        sessionID: sessionId || "",
        role: "user",
        text,
        time: { created: Date.now() },
      }
      setMessages((prev) => [...prev, userMessage])

      const parts: any[] = [{ type: "text", text }]
      if (selectedFiles?.length) {
        for (const f of selectedFiles) {
          parts.push({
            type: "text",
            text: `\n@${f.relativePath}${f.lineStart ? `#L${f.lineStart}${f.lineEnd ? `-${f.lineEnd}` : ""}` : ""}`,
            synthetic: true,
          })
        }
      }

      postMessage("sendPrompt", {
        sessionId,
        parts,
        model,
      })
    },
    [sessionId, postMessage],
  )

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  return { messages, isLoading, sendPrompt, scrollToBottom, messagesEndRef }
}
