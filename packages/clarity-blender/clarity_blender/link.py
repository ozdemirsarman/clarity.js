"""The live link's server: a page on this machine connects to http://127.0.0.1:7340/events (Server-Sent Events) and
is told what changes in Blender; it fetches the scene at /scene.glb. Pure Python, nothing of bpy: Blender's side
calls broadcast() and set_glb() from its own thread, and the server answers from threads of its own.

Only pages of this machine may connect (their Origin is localhost, 127.0.0.1 or [::1]), and only under this
server's own name: a page elsewhere cannot reach in, by its address or by a name made to point here."""

import json
import queue
import re
import socketserver
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LOCAL = re.compile(r'^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$')
ORIGIN = re.compile(r'^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$')


class _Server(ThreadingHTTPServer):
    # HTTPServer asks the system for this machine's full name when it starts (socket.getfqdn), which can
    # take half a minute where the name server is slow (on a Mac it did): this one does not ask.
    def server_bind(self):
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]


class LinkServer:
    def __init__(self, port=7340, host='127.0.0.1'):
        self.port, self.host = port, host
        self._clients = []
        self._lock = threading.Lock()
        self._glb = b''
        self._version = 0
        self._last = {}            # what was said last, by kind and name: a page that connects late is told it
        self._httpd = None
        self._thread = None

    # ── Blender's side ──
    def start(self):
        link = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = 'HTTP/1.1'

            def log_message(self, *a):
                pass

            def _allowed(self):
                host = self.headers.get('Host', '')
                origin = self.headers.get('Origin')
                return bool(LOCAL.match(host)) and (origin is None or bool(ORIGIN.match(origin)))

            def _cors(self):
                origin = self.headers.get('Origin')
                if origin:
                    self.send_header('Access-Control-Allow-Origin', origin)
                    self.send_header('Vary', 'Origin')

            def do_OPTIONS(self):
                if not self._allowed():
                    return self._refuse()
                self.send_response(204)
                self._cors()
                self.send_header('Access-Control-Allow-Methods', 'GET')
                self.send_header('Content-Length', '0')
                self.end_headers()

            def _refuse(self):
                body = b'clarity-blender: only pages of this machine may connect'
                self.send_response(403)
                self.send_header('Content-Type', 'text/plain')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def do_GET(self):
                if not self._allowed():
                    return self._refuse()
                path = self.path.split('?')[0]
                if path == '/scene.glb':
                    data = link._glb
                    self.send_response(200 if data else 404)
                    self._cors()
                    self.send_header('Content-Type', 'model/gltf-binary')
                    self.send_header('Cache-Control', 'no-store')
                    self.send_header('Content-Length', str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                    return
                if path == '/events':
                    q = queue.Queue()
                    with link._lock:
                        link._clients.append(q)
                        hello = [{'type': 'hello', 'version': link._version, 'glb': bool(link._glb)}] + list(link._last.values())
                    self.send_response(200)
                    self._cors()
                    self.send_header('Content-Type', 'text/event-stream')
                    self.send_header('Cache-Control', 'no-store')
                    self.send_header('Connection', 'keep-alive')
                    self.end_headers()
                    try:
                        for m in hello:
                            self.wfile.write(('data: %s\n\n' % json.dumps(m)).encode())
                        self.wfile.flush()
                        while True:
                            try:
                                m = q.get(timeout=15)
                            except queue.Empty:
                                self.wfile.write(b': still here\n\n')
                                self.wfile.flush()
                                continue
                            if m is None:
                                break
                            self.wfile.write(('data: %s\n\n' % json.dumps(m)).encode())
                            self.wfile.flush()
                    except (BrokenPipeError, ConnectionResetError, OSError):
                        pass
                    finally:
                        with link._lock:
                            if q in link._clients:
                                link._clients.remove(q)
                    return
                body = ('clarity-blender live link: %d page(s) connected, scene version %d\n' % (len(link._clients), link._version)).encode()
                self.send_response(200)
                self._cors()
                self.send_header('Content-Type', 'text/plain')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)

        self._httpd = _Server((self.host, self.port), Handler)
        self._httpd.daemon_threads = True
        self.port = self._httpd.server_address[1]
        self._thread = threading.Thread(target=self._httpd.serve_forever, name='clarity-link', daemon=True)
        self._thread.start()
        return self.port

    def stop(self):
        with self._lock:
            for q in self._clients:
                q.put(None)
            self._clients = []
        if self._httpd:
            self._httpd.shutdown()
            self._httpd.server_close()
            self._httpd = None

    @property
    def running(self):
        return self._httpd is not None

    @property
    def pages(self):
        with self._lock:
            return len(self._clients)

    def set_glb(self, data):
        """The scene, exported again: pages are told to fetch it."""
        with self._lock:
            self._glb = bytes(data)
            self._version += 1
            v = self._version
            # a new model has its objects where it says: what was said about them before is old news
            self._last = {k: m for k, m in self._last.items() if m.get('type') != 'transform'}
        self.broadcast({'type': 'reload', 'version': v})

    def broadcast(self, message):
        """Tell every page connected now (and remember the last word about each thing for the next)."""
        kind = message.get('type')
        if kind in ('transform', 'light', 'camera'):
            with self._lock:
                self._last[(kind, message.get('name', ''))] = message
        with self._lock:
            clients = list(self._clients)
        for q in clients:
            q.put(message)
