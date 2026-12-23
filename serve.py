# Local dev server with caching off, so edits show up on reload.
import http.server, functools, os, sys
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8820
root = os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
class S(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True
S(('127.0.0.1', port), functools.partial(H, directory=root)).serve_forever()
