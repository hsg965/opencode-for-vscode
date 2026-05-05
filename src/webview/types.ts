"use client"

import { type ReactNode, type Dispatch, type SetStateAction, createContext, useContext } from "react"

export interface SelectedFile {
  relativePath: string
  absolutePath: string
  type: "file" | "directory"
  lineStart?: number
  lineEnd?: number
}

export interface ChatMessage {
  id: string
  sessionID: string
  role: "user" | "assistant"
  text?: string
  parts?: any[]
  time?: { created: number }
  model?: { providerID: string; modelID: string }
  error?: any
}

export interface Session {
  id: string
  title: string
  directory: string
  time: { created: number; updated: number }
}

export interface Provider {
  id: string
  name: string
  models: Record<string, { id: string; name: string }>
}

export type MessageType =
  | "ready"
  | "createSession"
  | "deleteSession"
  | "switchSession"
  | "sendPrompt"
  | "listFiles"
  | "readFile"
  | "findFiles"
  | "getProviders"
  | "getConfig"
  | "updateConfig"
  | "setAuth"
  | "abortSession"
