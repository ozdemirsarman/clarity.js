// The panel put on a page: it finds how to reach the session behind it, by where it runs.
//   in an editor's webview   acquireVsCodeApi(): postMessage out, a `message` event in
//   in the desktop window    POST /say out, an event stream (/events) in, each with the window's token
import { mount } from '@ozsarman/clarityjs/runtime'
import { Panel } from './Panel.clarity'

function bridge() {
  if (typeof acquireVsCodeApi === 'function') {
    const editor = acquireVsCodeApi()
    return {
      can: { editorDiff: true },
      post: (message) => editor.postMessage(message),
      listen(fn) { const hear = (e) => fn(e.data); addEventListener('message', hear); return () => removeEventListener('message', hear) },
    }
  }
  const token = document.querySelector('meta[name="clarity-agent-token"]')?.content ?? ''
  return {
    can: {},
    post: (message) => fetch('/say', { method: 'POST', headers: { 'content-type': 'application/json', 'x-clarity-agent': token }, body: JSON.stringify(message) }).catch(() => {}),
    listen(fn) {
      const stream = new EventSource('/events?t=' + encodeURIComponent(token))
      stream.onmessage = (e) => fn(JSON.parse(e.data))
      return () => stream.close()
    },
  }
}

mount(Panel, document.getElementById('ca-root'), { bridge: bridge() })
