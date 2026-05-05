"use client"

import { useState } from "react"
import { useFileTree } from "../hooks/useFileTree"
import type { SelectedFile } from "../types"
import {
  Folder,
  File,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  X,
  Search,
} from "lucide-react"

interface FilePickerProps {
  compact?: boolean
}

export function FilePicker({ compact = false }: FilePickerProps) {
  const {
    treeState,
    selectedFiles,
    searchQuery,
    searchResults,
    toggleExpand,
    toggleFileSelection,
    removeSelectedFile,
    searchFiles,
    clearSelection,
  } = useFileTree()

  const [showSearch, setShowSearch] = useState(false)

  const renderNode = (node: any, depth: number) => {
    const state = treeState[node.path] || {
      expanded: false,
      loaded: false,
    }
    const isExpanded = state.expanded
    const isSelected = selectedFiles.some(
      (f) => f.relativePath === node.path,
    )

    return (
      <div key={node.path}>
        <div
          className={`flex items-center gap-1 px-1 py-0.5 cursor-pointer hover:bg-accent rounded text-xs ${
            isSelected ? "bg-primary/10 text-primary" : ""
          } ${node.ignored ? "opacity-50" : ""}`}
          style={{ paddingLeft: `${depth * 12 + 4}px` }}
          onClick={() => {
            if (node.type === "directory") {
              toggleExpand(node.path)
            } else {
              toggleFileSelection({
                relativePath: node.path,
                absolutePath: node.absolute,
                type: node.type,
              })
            }
          }}
        >
          {node.type === "directory" ? (
            isExpanded ? (
              <ChevronDown className="h-3 w-3 shrink-0" />
            ) : (
              <ChevronRight className="h-3 w-3 shrink-0" />
            )
          ) : (
            <span className="w-3 shrink-0" />
          )}
          {node.type === "directory" ? (
            isExpanded ? (
              <FolderOpen className="h-3 w-3 shrink-0" />
            ) : (
              <Folder className="h-3 w-3 shrink-0" />
            )
          ) : (
            <File className="h-3 w-3 shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
        </div>
        {node.type === "directory" && isExpanded && state.children && (
          <div>
            {state.children.map((child: any) =>
              renderNode(child, depth + 1),
            )}
          </div>
        )}
      </div>
    )
  }

  const rootNodes = treeState[""]?.children || []

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-2 py-1 border-b">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Files
        </span>
        <div className="flex items-center gap-1">
          <button
            className="p-0.5 hover:bg-accent rounded"
            onClick={() => setShowSearch(!showSearch)}
          >
            <Search className="h-3 w-3" />
          </button>
        </div>
      </div>

      {showSearch && (
        <div className="px-2 py-1">
          <input
            type="text"
            className="w-full bg-input text-xs px-2 py-1 rounded border border-border focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => searchFiles(e.target.value)}
          />
          {searchResults.length > 0 && (
            <div className="mt-1 max-h-32 overflow-y-auto">
              {searchResults.map((path) => (
                <div
                  key={path}
                  className="text-xs px-1 py-0.5 cursor-pointer hover:bg-accent rounded truncate"
                  onClick={() =>
                    toggleFileSelection({
                      relativePath: path,
                      absolutePath: path,
                      type: "file",
                    })
                  }
                >
                  {path}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto py-1">
        {rootNodes.map((node: any) => renderNode(node, 0))}
      </div>

      {selectedFiles.length > 0 && (
        <div className="border-t px-2 py-1.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-muted-foreground">
              Selected ({selectedFiles.length})
            </span>
            <button
              className="text-xs text-muted-foreground hover:text-foreground"
              onClick={clearSelection}
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {selectedFiles.map((f) => (
              <span
                key={f.relativePath}
                className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded"
              >
                <span className="truncate max-w-[120px]">
                  @{f.relativePath}
                </span>
                <button
                  className="hover:text-destructive"
                  onClick={() => removeSelectedFile(f.relativePath)}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
