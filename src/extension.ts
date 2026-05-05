import * as vscode from "vscode"
import { SidebarProvider } from "./sidebar"
import { startServer, stopServer, getClient } from "./client"

export function activate(context: vscode.ExtensionContext) {
  const provider = new SidebarProvider(context)

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      "opencode.chatView",
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
      },
    ),
  )

  context.subscriptions.push(
    vscode.commands.registerCommand("opencode.openSidebar", () => {
      vscode.commands.executeCommand(
        "workbench.view.extension.opencode",
      )
    }),
  )

  const openTerminalDisposable = vscode.commands.registerCommand(
    "opencode.openTerminal",
    async () => {
      const existingTerminal = vscode.window.terminals.find(
        (t) => t.name === "opencode",
      )
      if (existingTerminal) {
        existingTerminal.show()
        return
      }
      await openTerminal()
    },
  )

  const openNewTerminalDisposable = vscode.commands.registerCommand(
    "opencode.openNewTerminal",
    async () => {
      await openTerminal()
    },
  )

  const addFilepathDisposable = vscode.commands.registerCommand(
    "opencode.addFilepathToTerminal",
    async () => {
      const fileRef = getActiveFile()
      if (!fileRef) return
      const terminal = vscode.window.activeTerminal
      if (terminal && terminal.name === "opencode") {
        terminal.sendText(fileRef, false)
        terminal.show()
      }
    },
  )

  context.subscriptions.push(
    openTerminalDisposable,
    openNewTerminalDisposable,
    addFilepathDisposable,
  )

  vscode.workspace.onDidChangeConfiguration(async (e) => {
    if (
      e.affectsConfiguration("opencode.apiKeys") ||
      e.affectsConfiguration("opencode.provider") ||
      e.affectsConfiguration("opencode.model") ||
      e.affectsConfiguration("opencode.smallModel") ||
      e.affectsConfiguration("opencode.theme")
    ) {
      try {
        const client = await getClient()
        const config = vscode.workspace.getConfiguration("opencode")
        const model = config.get<string>("model") || ""
        const smallModel = config.get<string>("smallModel") || ""

        await client.config.update({
          body: {
            model: model || undefined,
            small_model: smallModel || undefined,
            theme: config.get<string>("theme") || "opencode",
          } as any,
        })

        if (e.affectsConfiguration("opencode.apiKeys")) {
          const apiKeys = config.get<Record<string, string>>("apiKeys") || {}
          for (const [providerID, key] of Object.entries(apiKeys)) {
            if (key) {
              try {
                await client.auth.set({
                  // @ts-ignore
                  path: { id: providerID },
                  body: { type: "api", key },
                })
              } catch {}
            }
          }
        }
      } catch {}
    }
  })

  const autostart = vscode.workspace
    .getConfiguration("opencode")
    .get<boolean>("autostart", true)
  if (autostart) {
    startServer().catch(() => {})
  }

  async function openTerminal() {
    const port = Math.floor(Math.random() * (65535 - 16384 + 1)) + 16384
    const terminal = vscode.window.createTerminal({
      name: "opencode",
      location: {
        viewColumn: vscode.ViewColumn.Beside,
        preserveFocus: false,
      },
      env: {
        OPENCODE_CALLER: "vscode",
      },
    })
    terminal.show()
    terminal.sendText(`opencode --port ${port}`)

    const fileRef = getActiveFile()
    if (!fileRef) return

    let tries = 10
    do {
      await new Promise((resolve) => setTimeout(resolve, 200))
      try {
        await fetch(`http://localhost:${port}/app`)
        break
      } catch {}
      tries--
    } while (tries > 0)

    if (tries > 0) {
      await fetch(`http://localhost:${port}/tui/append-prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `In ${fileRef}` }),
      })
      terminal.show()
    }
  }

  function getActiveFile() {
    const activeEditor = vscode.window.activeTextEditor
    if (!activeEditor) return undefined

    const document = activeEditor.document
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(
      document.uri,
    )
    if (!workspaceFolder) return undefined

    const relativePath = vscode.workspace.asRelativePath(document.uri)
    let filepathWithAt = `@${relativePath}`

    const selection = activeEditor.selection
    if (!selection.isEmpty) {
      const startLine = selection.start.line + 1
      const endLine = selection.end.line + 1
      if (startLine === endLine) {
        filepathWithAt += `#L${startLine}`
      } else {
        filepathWithAt += `#L${startLine}-${endLine}`
      }
    }
    return filepathWithAt
  }
}

export function deactivate() {
  stopServer()
}
