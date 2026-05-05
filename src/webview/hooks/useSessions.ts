"use client"

import { useState, useCallback, useEffect } from "react"
import { useOpencodeClient } from "./useOpencodeClient"
import type { Session } from "../types"

export function useSessions() {
  const { postMessage, onMessage } = useOpencodeClient()
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)

  useEffect(() => {
    const unsub1 = onMessage("sessions", (msg) => {
      setSessions(msg.sessions || [])
    })
    const unsub2 = onMessage("session", (msg) => {
      if (msg.id) {
        setActiveSessionId(msg.id)
        setSessions((prev) => {
          const exists = prev.find((s) => s.id === msg.id)
          if (exists) {
            return prev.map((s) => (s.id === msg.id ? { ...s, ...msg } : s))
          }
          return [msg, ...prev]
        })
      }
    })
    return () => {
      unsub1()
      unsub2()
    }
  }, [onMessage])

  const createSession = useCallback(
    (title?: string) => {
      postMessage("createSession", { title: title || "New Session" })
    },
    [postMessage],
  )

  const deleteSession = useCallback(
    (sessionId: string) => {
      postMessage("deleteSession", { sessionId })
    },
    [postMessage],
  )

  const switchSession = useCallback(
    (sessionId: string) => {
      setActiveSessionId(sessionId)
      postMessage("switchSession", { sessionId })
    },
    [postMessage],
  )

  const refresh = useCallback(() => {
    postMessage("getSessions")
  }, [postMessage])

  return {
    sessions,
    activeSessionId,
    createSession,
    deleteSession,
    switchSession,
    refresh,
  }
}
