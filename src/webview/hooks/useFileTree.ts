"use client"

import { useState, useCallback, useEffect } from "react"
import { useOpencodeClient } from "./useOpencodeClient"
import type { SelectedFile } from "../types"

interface FileNode {
  name: string
  path: string
  absolute: string
  type: "file" | "directory"
  ignored: boolean
}

interface TreeState {
  [path: string]: {
    expanded: boolean
    loaded: boolean
    children: FileNode[]
  }
}

export function useFileTree() {
  const { postMessage, onMessage } = useOpencodeClient()
  const [treeState, setTreeState] = useState<TreeState>({
    "": { expanded: true, loaded: false, children: [] },
  })
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<string[]>([])

  useEffect(() => {
    postMessage("listFiles", { path: "" })
  }, [postMessage])

  useEffect(() => {
    const unsub = onMessage("files", (msg) => {
      const pathKey = msg.path || ""
      setTreeState((prev) => ({
        ...prev,
        [pathKey]: {
          expanded: true,
          loaded: true,
          children: msg.nodes || [],
        },
      }))
    })
    return unsub
  }, [onMessage])

  useEffect(() => {
    const unsub = onMessage("fileResults", (msg) => {
      setSearchResults(msg.results || [])
    })
    return unsub
  }, [onMessage])

  const loadDirectory = useCallback(
    (dirPath: string) => {
      postMessage("listFiles", { path: dirPath })
    },
    [postMessage],
  )

  const toggleExpand = useCallback(
    (dirPath: string) => {
      setTreeState((prev) => {
        const current = prev[dirPath]
        if (!current) {
          loadDirectory(dirPath)
          return {
            ...prev,
            [dirPath]: { expanded: true, loaded: false, children: [] },
          }
        }
        const newExpanded = !current.expanded
        if (newExpanded && !current.loaded) {
          loadDirectory(dirPath)
        }
        return {
          ...prev,
          [dirPath]: { ...current, expanded: newExpanded },
        }
      })
    },
    [loadDirectory],
  )

  const toggleFileSelection = useCallback(
    (file: SelectedFile) => {
      setSelectedFiles((prev) => {
        const exists = prev.find(
          (f) => f.relativePath === file.relativePath,
        )
        if (exists) {
          return prev.filter((f) => f.relativePath !== file.relativePath)
        }
        return [...prev, file]
      })
    },
    [],
  )

  const removeSelectedFile = useCallback((relativePath: string) => {
    setSelectedFiles((prev) =>
      prev.filter((f) => f.relativePath !== relativePath),
    )
  }, [])

  const searchFiles = useCallback(
    (query: string) => {
      setSearchQuery(query)
      if (query.length > 1) {
        postMessage("findFiles", { query })
      } else {
        setSearchResults([])
      }
    },
    [postMessage],
  )

  const clearSelection = useCallback(() => {
    setSelectedFiles([])
  }, [])

  return {
    treeState,
    selectedFiles,
    searchQuery,
    searchResults,
    toggleExpand,
    toggleFileSelection,
    removeSelectedFile,
    searchFiles,
    clearSelection,
  }
}
