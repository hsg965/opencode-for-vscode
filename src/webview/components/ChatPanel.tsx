"use client"

import type { ChatMessage } from "../types"
import { MessageRenderer } from "./MessageRenderer"
import { Bot, User, Loader2 } from "lucide-react"

interface ChatPanelProps {
  messages: ChatMessage[]
  isLoading: boolean
  messagesEndRef: React.RefObject<HTMLDivElement | null>
}

export function ChatPanel({
  messages,
  isLoading,
  messagesEndRef,
}: ChatPanelProps) {
  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
        <Bot className="h-12 w-12 mb-4 opacity-50" />
        <p className="text-sm font-medium mb-1">
          Start a conversation
        </p>
        <p className="text-xs text-center max-w-xs">
          Describe what you want to do. Use the file picker on the right
          to add file context with @mentions.
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
      {messages.map((msg) => (
        <div key={msg.id} className="flex gap-3">
          <div className="shrink-0 mt-0.5">
            {msg.role === "user" ? (
              <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-3.5 w-3.5 text-primary" />
              </div>
            ) : (
              <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center">
                <Bot className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted-foreground mb-1 font-medium">
              {msg.role === "user" ? "You" : "OpenCode"}
            </div>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <MessageRenderer message={msg} />
            </div>
          </div>
        </div>
      ))}
      {isLoading && (
        <div className="flex gap-3">
          <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center shrink-0">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          </div>
          <div className="text-sm text-muted-foreground">
            Thinking...
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  )
}
