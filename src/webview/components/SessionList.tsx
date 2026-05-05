"use client"

import { useSessions } from "../hooks/useSessions"
import { Plus, Trash2, MessageSquare } from "lucide-react"

export function SessionList() {
  const { sessions, activeSessionId, createSession, deleteSession, switchSession } =
    useSessions()

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-2 py-1.5 border-b">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Sessions
        </span>
        <button
          className="p-0.5 hover:bg-accent rounded"
          onClick={() => createSession()}
          title="New session"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {sessions.length === 0 ? (
          <div className="p-4 text-xs text-muted-foreground text-center">
            No sessions yet. Click + to create one.
          </div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.id}
              className={`flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-accent group ${
                session.id === activeSessionId
                  ? "bg-accent"
                  : ""
              }`}
              onClick={() => switchSession(session.id)}
            >
              <MessageSquare className="h-3 w-3 shrink-0 text-muted-foreground" />
              <span className="text-xs truncate flex-1">
                {session.title || "Untitled"}
              </span>
              <button
                className="p-0.5 opacity-0 group-hover:opacity-100 hover:text-destructive rounded"
                onClick={(e) => {
                  e.stopPropagation()
                  deleteSession(session.id)
                }}
                title="Delete session"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
