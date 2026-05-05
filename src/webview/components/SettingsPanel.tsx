"use client"

import { useState, useEffect } from "react"
import { useOpencodeClient } from "../hooks/useOpencodeClient"
import { Key, Save } from "lucide-react"

export function SettingsPanel() {
  const { postMessage, onMessage } = useOpencodeClient()
  const [apiKey, setApiKey] = useState("")
  const [providerID, setProviderID] = useState("")
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const unsub = onMessage("config", (msg) => {
      if (msg.provider && !providerID) {
        setProviderID(msg.provider)
      }
      if (msg.apiKeys && msg.provider) {
        const keys = msg.apiKeys as Record<string, string>
        if (keys[msg.provider]) {
          setApiKey(keys[msg.provider])
        }
      }
    })
    return unsub
  }, [onMessage])

  const handleSave = () => {
    if (providerID && apiKey) {
      postMessage("setAuth", { providerID, key: apiKey })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-2 py-1.5 border-b">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Settings
        </span>
      </div>
      <div className="p-3 space-y-3">
        <div>
          <label className="text-xs text-muted-foreground block mb-1">
            Provider ID
          </label>
          <input
            type="text"
            className="w-full bg-input text-xs px-2 py-1.5 rounded border border-border focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="e.g. anthropic"
            value={providerID}
            onChange={(e) => setProviderID(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">
            API Key
          </label>
          <div className="flex gap-1">
            <input
              type="password"
              className="flex-1 bg-input text-xs px-2 py-1.5 rounded border border-border focus:outline-none focus:ring-1 focus:ring-ring"
              placeholder="Your API key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <button
              className={`p-1.5 rounded text-xs flex items-center gap-1 transition-colors ${
                saved
                  ? "bg-green-600 text-white"
                  : "bg-primary text-primary-foreground hover:opacity-90"
              }`}
              onClick={handleSave}
            >
              {saved ? "✓" : <Save className="h-3 w-3" />}
            </button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          API keys are stored in VS Code settings and synced to the
          OpenCode server.
        </p>
      </div>
    </div>
  )
}
