"use client"

import { useState, useRef, useEffect } from "react"
import { Send } from "lucide-react"
import type { SelectedFile } from "../types"

interface PromptInputProps {
  onSubmit: (
    text: string,
    files?: { relativePath: string; lineStart?: number; lineEnd?: number }[],
    model?: { providerID: string; modelID: string },
  ) => void
  selectedFiles?: SelectedFile[]
  isLoading?: boolean
  placeholder?: string
}

export function PromptInput({
  onSubmit,
  selectedFiles = [],
  isLoading = false,
  placeholder = "Describe what you want to do... (use @ to reference files)",
}: PromptInputProps) {
  const [text, setText] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 200) + "px"
    }
  }, [text])

  const handleSubmit = () => {
    const trimmed = text.trim()
    if (!trimmed || isLoading) return
    onSubmit(trimmed, selectedFiles)
    setText("")
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="border-t bg-background p-3">
      {selectedFiles.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {selectedFiles.map((f) => (
            <span
              key={f.relativePath}
              className="inline-flex items-center text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded"
            >
              @{f.relativePath}
              {f.lineStart
                ? `#L${f.lineStart}${f.lineEnd ? `-${f.lineEnd}` : ""}`
                : ""}
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <textarea
          ref={textareaRef}
          className="flex-1 resize-none bg-input text-sm px-3 py-2 rounded-md border border-border focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
          rows={2}
          placeholder={placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className={`self-end p-2 rounded-md transition-colors ${
            text.trim() && !isLoading
              ? "bg-primary text-primary-foreground hover:opacity-90"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          }`}
          onClick={handleSubmit}
          disabled={!text.trim() || isLoading}
        >
          {isLoading ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  )
}
