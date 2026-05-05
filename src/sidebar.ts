import * as vscode from "vscode"
import * as path from "path"
import {
  startServer,
  getClient,
  stopServer,
  subscribeEvents,
} from "./client"
import type {
  Session,
  Config,
  Provider,
  FileNode,
  FileContent,
} from "@opencode-ai/sdk"

const EXT_TO_WEBVIEW = "ext-to-webview"
const WEBVIEW_TO_EXT = "webview-to-ext"

interface WebviewMessage {
  type: string
  [key: string]: any
}

export class SidebarProvider implements vscode.WebviewViewProvider {
  private _view?: vscode.WebviewView

  constructor(
    private readonly _context: vscode.ExtensionContext,
  ) {}

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ): void {
    this._view = webviewView

    const isDev = this._context.extensionMode === vscode.ExtensionMode.Development

    webviewView.webview.options = {
      enableScripts: true,
    }

    if (isDev) {
      webviewView.webview.html = this._getDevHtml()
    } else {
      webviewView.webview.html = this._getProdHtml(webviewView)
    }

    this._setupMessageListener(webviewView)
    this._setupEventForwarding()
  }

  private _getDevHtml(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src http://localhost:5173 'unsafe-inline'; style-src http://localhost:5173 'unsafe-inline'; connect-src ws://localhost:5173 http://localhost:5173; font-src http://localhost:5173; img-src http://localhost:5173 data:;" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="http://localhost:5173/@vite/client"></script>
  <script type="module" src="http://localhost:5173/src/webview/main.tsx"></script>
</body>
</html>`
  }

  private _getProdHtml(webviewView: vscode.WebviewView): string {
    const scriptUri = webviewView.webview.asWebviewUri(
      vscode.Uri.joinPath(
        this._context.extensionUri,
        "dist",
        "webview",
        "assets",
        "index.js",
      ),
    )
    const styleUri = webviewView.webview.asWebviewUri(
      vscode.Uri.joinPath(
        this._context.extensionUri,
        "dist",
        "webview",
        "assets",
        "index.css",
      ),
    )

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="${scriptUri}"></script>
</body>
</html>`
  }

  private _setupMessageListener(webviewView: vscode.WebviewView) {
    webviewView.webview.onDidReceiveMessage(
      async (message: WebviewMessage) => {
        try {
          await this._handleMessage(message)
        } catch (error: any) {
          this._postMessage("error", {
            message: error.message || String(error),
          })
        }
      },
    )
  }

  private _setupEventForwarding() {
    subscribeEvents((event: any) => {
      this._postMessage("event", event)
    })
  }

  private async _handleMessage(message: WebviewMessage) {
    const client = await getClient()

    switch (message.type) {
      case "ready": {
        const config = vscode.workspace.getConfiguration("opencode")
        this._postMessage("config", {
          provider: config.get("provider"),
          model: config.get("model"),
          theme: config.get("theme"),
          smallModel: config.get("smallModel"),
          apiKeys: config.get("apiKeys"),
        })

        try {
          const providers = await client.config.providers()
          this._postMessage("providers", {
            providers: providers.data?.providers ?? [],
            default: providers.data?.default ?? {},
          })
        } catch {}

        try {
          const sessions = await client.session.list()
          this._postMessage("sessions", sessions.data ?? [])
        } catch {}
        break
      }

      case "createSession": {
        const session = await client.session.create({
          body: { title: message.title || "New Session" },
        })
        this._postMessage("session", session.data)
        const sessions = await client.session.list()
        this._postMessage("sessions", sessions.data ?? [])
        break
      }

      case "deleteSession": {
        await client.session.delete({
          path: { id: message.sessionId },
        })
        const sessions = await client.session.list()
        this._postMessage("sessions", sessions.data ?? [])
        break
      }

      case "switchSession": {
        const [session, messages] = await Promise.all([
          client.session.get({ path: { id: message.sessionId } }),
          client.session.messages({
            path: { id: message.sessionId },
          }),
        ])
        this._postMessage("session", session.data)
        this._postMessage("messages", {
          sessionId: message.sessionId,
          messages: messages.data ?? [],
        })
        break
      }

      case "sendPrompt": {
        const result = await client.session.prompt({
          path: { id: message.sessionId },
          body: {
            parts: message.parts ?? [
              { type: "text", text: message.text ?? "" },
            ],
            model: message.model,
          },
        })
        this._postMessage("messageResponse", result.data)

        const messages = await client.session.messages({
          path: { id: message.sessionId },
        })
        this._postMessage("messages", {
          sessionId: message.sessionId,
          messages: messages.data ?? [],
        })
        break
      }

      case "listFiles": {
        try {
          const files = await client.file.list({
            query: { path: message.path || "" },
          })
          this._postMessage("files", {
            path: message.path || "",
            nodes: files.data ?? [],
          })
        } catch (e: any) {
          this._postMessage("files", {
            path: message.path || "",
            nodes: [],
            error: e?.message,
          })
        }
        break
      }

      case "readFile": {
        const content = await client.file.read({
          query: { path: message.path },
        })
        this._postMessage("fileContent", content.data)
        break
      }

      case "findFiles": {
        const results = await client.find.files({
          query: {
            query: message.query,
            type: message.fileType,
          },
        })
        this._postMessage("fileResults", {
          query: message.query,
          results: results.data ?? [],
        })
        break
      }

      case "getProviders": {
        const providers = await client.config.providers()
        this._postMessage("providers", {
          providers: providers.data?.providers ?? [],
          default: providers.data?.default ?? {},
        })
        break
      }

      case "getConfig": {
        const config = await client.config.get()
        this._postMessage("serverConfig", config.data)
        break
      }

      case "updateConfig": {
        await client.config.update({
          body: message.config as any,
        })
        const config = await client.config.get()
        this._postMessage("serverConfig", config.data)
        break
      }

      case "setAuth": {
        await client.auth.set({
          // @ts-ignore
          path: { id: message.providerID },
          body: { type: "api", key: message.key },
        })

        const config = vscode.workspace.getConfiguration("opencode")
        const apiKeys = config.get<Record<string, string>>("apiKeys") || {}
        apiKeys[message.providerID] = message.key
        await config.update(
          "apiKeys",
          apiKeys,
          vscode.ConfigurationTarget.Global,
        )
        break
      }

      case "abortSession": {
        await client.session.abort({
          path: { id: message.sessionId },
        })
        break
      }
    }
  }

  private _postMessage(type: string, data?: any) {
    this._view?.webview.postMessage({ type, ...(data || {}) })
  }

  dispose() {
    stopServer()
  }
}
