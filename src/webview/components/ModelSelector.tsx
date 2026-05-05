"use client"

import { useState, useEffect } from "react"
import { useOpencodeClient } from "../hooks/useOpencodeClient"
import type { Provider } from "../types"
import { ChevronDown } from "lucide-react"

interface ModelSelectorProps {
  onModelChange?: (providerID: string, modelID: string) => void
}

export function ModelSelector({ onModelChange }: ModelSelectorProps) {
  const { postMessage, onMessage } = useOpencodeClient()
  const [providers, setProviders] = useState<Provider[]>([])
  const [selectedProviderId, setSelectedProviderId] = useState("")
  const [selectedModelId, setSelectedModelId] = useState("")
  const [open, setOpen] = useState(false)

  useEffect(() => {
    postMessage("getProviders")

    const unsub1 = onMessage("providers", (msg) => {
      const list = msg.providers || []
      setProviders(list)
      if (msg.default) {
        const firstProvider = Object.keys(msg.default)[0]
        if (firstProvider && !selectedProviderId) {
          setSelectedProviderId(firstProvider)
          setSelectedModelId(msg.default[firstProvider])
        }
      }
    })

    const unsub2 = onMessage("config", (msg) => {
      if (msg.model && !selectedProviderId) {
        const [providerID, modelID] = msg.model.split("/")
        if (providerID) setSelectedProviderId(providerID)
        if (modelID) setSelectedModelId(modelID)
      }
    })

    return () => {
      unsub1()
      unsub2()
    }
  }, [onMessage, postMessage])

  const selectedProvider = providers.find(
    (p) => p.id === selectedProviderId,
  )
  const modelIds = selectedProvider
    ? Object.keys(selectedProvider.models || {})
    : []

  const displayName = selectedProviderId && selectedModelId
    ? `${selectedProviderId}/${selectedModelId}`
    : "Select model..."

  const handleSelect = (providerID: string, modelID: string) => {
    setSelectedProviderId(providerID)
    setSelectedModelId(modelID)
    setOpen(false)
    onModelChange?.(providerID, modelID)
  }

  return (
    <div className="relative">
      <button
        className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-accent w-full text-left"
        onClick={() => setOpen(!open)}
      >
        <span className="truncate flex-1">{displayName}</span>
        <ChevronDown className="h-3 w-3 shrink-0" />
      </button>
      {open && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover border rounded-md shadow-lg max-h-64 overflow-y-auto">
          {providers.map((provider) => (
            <div key={provider.id}>
              <div className="px-2 py-1 text-xs font-semibold text-muted-foreground bg-muted">
                {provider.name || provider.id}
              </div>
              {Object.entries(provider.models || {}).map(
                ([modelID, model]) => (
                  <div
                    key={`${provider.id}/${modelID}`}
                    className={`px-3 py-1 text-xs cursor-pointer hover:bg-accent ${
                      selectedProviderId === provider.id &&
                      selectedModelId === modelID
                        ? "bg-primary/10 text-primary"
                        : ""
                    }`}
                    onClick={() => handleSelect(provider.id, modelID)}
                  >
                    {model.name || modelID}
                  </div>
                ),
              )}
            </div>
          ))}
          {providers.length === 0 && (
            <div className="px-3 py-2 text-xs text-muted-foreground">
              No providers configured. Run /connect in terminal first.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
