"use client"

import { useState } from "react"
import { useSessions } from "./hooks/useSessions"
import { useMessages } from "./hooks/useMessages"
import { useFileTree } from "./hooks/useFileTree"
import { SessionList } from "./components/SessionList"
import { FilePicker } from "./components/FilePicker"
import { ChatPanel } from "./components/ChatPanel"
import { PromptInput } from "./components/PromptInput"
import { ModelSelector } from "./components/ModelSelector"
import { SettingsPanel } from "./components/SettingsPanel"
import type { SelectedFile } from "./types"
import {
  PanelLeftOpen,
  PanelRightOpen,
  Settings,
  MessageSquare,
} from "lucide-react"

type RightPanel = "files" | "settings" | null

export default function App() {
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightPanel, setRightPanel] = useState<RightPanel>("files")
  const [activeModel, setActiveModel] = useState<{
    providerID: string
    modelID: string
  } | null>(null)

  const { activeSessionId, createSession } = useSessions()
  const { messages, isLoading, sendPrompt, messagesEndRef } =
    useMessages(activeSessionId)
  const { selectedFiles } = useFileTree()

  const handleSend = (
    text: string,
    files?: { relativePath: string; lineStart?: number; lineEnd?: number }[],
    model?: { providerID: string; modelID: string },
  ) => {
    if (!activeSessionId) {
      createSession()
      return
    }
    sendPrompt(text, files, model || activeModel || undefined)
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="flex items-center justify-between px-3 py-1.5 border-b bg-background shrink-0">
        <div className="flex items-center gap-2">
          <button
            className="p-1 rounded hover:bg-accent"
            onClick={() => setLeftOpen(!leftOpen)}
            title="Toggle sessions panel"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold">OpenCode</span>
        </div>
        <div className="flex items-center gap-1">
          <ModelSelector
            onModelChange={(providerID, modelID) =>
              setActiveModel({ providerID, modelID })
            }
          />
          <button
            className={`p-1 rounded hover:bg-accent ${
              rightPanel === "files" ? "bg-accent" : ""
            }`}
            onClick={() =>
              setRightPanel(rightPanel === "files" ? null : "files")
            }
            title="File picker"
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>
          <button
            className={`p-1 rounded hover:bg-accent ${
              rightPanel === "settings" ? "bg-accent" : ""
            }`}
            onClick={() =>
              setRightPanel(
                rightPanel === "settings" ? null : "settings",
              )
            }
            title="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {leftOpen && (
          <div className="w-48 shrink-0 border-r bg-background overflow-hidden">
            <SessionList />
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <ChatPanel
            messages={messages}
            isLoading={isLoading}
            messagesEndRef={messagesEndRef}
          />
          <PromptInput
            onSubmit={handleSend}
            selectedFiles={selectedFiles}
            isLoading={isLoading}
          />
        </div>

        {rightPanel && (
          <div className="w-56 shrink-0 border-l bg-background overflow-hidden">
            {rightPanel === "files" && <FilePicker />}
            {rightPanel === "settings" && <SettingsPanel />}
          </div>
        )}
      </div>
    </div>
  )
}
