"use client"

import type { ChatMessage } from "../types"

interface MessageRendererProps {
  message: ChatMessage
}

export function MessageRenderer({ message }: MessageRendererProps) {
  const renderParts = () => {
    if (message.parts && message.parts.length > 0) {
      return message.parts.map((part: any, i: number) => {
        switch (part.type) {
          case "text":
            return (
              <p key={part.id || i} className="whitespace-pre-wrap break-words text-sm">
                {part.text}
              </p>
            )
          case "reasoning":
            return (
              <details
                key={part.id || i}
                className="my-2"
                open
              >
                <summary className="text-xs text-muted-foreground cursor-pointer">
                  Reasoning
                </summary>
                <div className="mt-1 text-xs text-muted-foreground bg-muted rounded p-2 whitespace-pre-wrap">
                  {part.text}
                </div>
              </details>
            )
          case "tool":
            return (
              <details key={part.id || i} className="my-2">
                <summary className="text-xs text-muted-foreground cursor-pointer font-mono">
                  Tool: {part.tool} - {part.state?.status || "pending"}
                </summary>
                <div className="mt-1">
                  {part.state?.status === "completed" && part.state.output && (
                    <pre className="text-xs bg-muted rounded p-2 overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto">
                      {typeof part.state.output === "string"
                        ? part.state.output
                        : JSON.stringify(part.state.output, null, 2)}
                    </pre>
                  )}
                  {part.state?.status === "error" && (
                    <div className="text-xs text-destructive bg-destructive/10 rounded p-2">
                      {part.state.error}
                    </div>
                  )}
                </div>
              </details>
            )
          case "file":
            return (
              <div
                key={part.id || i}
                className="my-2 text-xs text-muted-foreground bg-muted rounded p-2 flex items-center gap-2"
              >
                📎 {part.filename || part.url}
              </div>
            )
          case "patch":
            return (
              <div
                key={part.id || i}
                className="my-2 text-xs text-muted-foreground bg-muted rounded p-2"
              >
                📝 Modified: {part.files?.join(", ") || "files"}
              </div>
            )
          case "step-start":
            return null
          case "step-finish":
            return (
              <div
                key={part.id || i}
                className="my-2 text-xs text-muted-foreground"
              >
                ✓ Step finished (tokens:{" "}
                {part.tokens?.input + part.tokens?.output})
              </div>
            )
          default:
            return null
        }
      })
    }

    if (message.text) {
      return (
        <p className="whitespace-pre-wrap break-words text-sm">
          {message.text}
        </p>
      )
    }

    return <span className="text-xs text-muted-foreground">(empty message)</span>
  }

  return <div>{renderParts()}</div>
}
