"""Local preview. Keep the origin stable so offline saves remain available."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from http.client import HTTPConnection
import os
import subprocess
import sys
import webbrowser

DIST = Path(__file__).resolve().parents[1] / 'dist'
ADDRESS = ('127.0.0.1', 8176)
URL = 'http://127.0.0.1:8176/'

class Preview(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript',
                      '.css': 'text/css', '.webp': 'image/webp', '.glb': 'model/gltf-binary'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Afterwish-Preview', '1')
        super().end_headers()

    def log_request(self, code='-', size='-'):
        if str(code).startswith(('4', '5')):
            super().log_request(code, size)

def main():
    if any(not (DIST / f).is_file() for f in ['index.html', 'game.js', 'models/avatars.bin']):
        sys.exit('Preview build incomplete. Run npm run build in the game folder.')
    try:
        server = ThreadingHTTPServer(ADDRESS, partial(Preview, directory=str(DIST)))
    except OSError:
        server = None
    if server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
    probe = HTTPConnection(*ADDRESS, timeout=4)
    try:
        probe.request('HEAD', '/')
        page = probe.getresponse()
        if page.status != 200 or page.getheader('X-Afterwish-Preview') != '1':
            sys.exit('Port 8176 is busy. Close the previous preview window and try again.')
    except OSError:
        sys.exit('Cannot reach the preview on port 8176. Close the previous preview and try again.')
    finally:
        probe.close()
    print('Afterwish is ready at ' + URL, flush=True)
    if '--no-browser' not in sys.argv:
        # A blocking browser launcher must never hold up the first HTTP request.
        firefox = Path(os.environ.get('ProgramFiles', '')) / 'Mozilla Firefox/firefox.exe'
        chrome = next((exe for folder in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA')
                       if os.environ.get(folder)
                       if (exe := Path(os.environ[folder]) / 'Google/Chrome/Application/chrome.exe').is_file()), None)
        if '--chrome' in sys.argv:
            if not chrome:
                sys.exit('Chrome was not found. Install Google Chrome or open this preview from Chrome.')
            subprocess.Popen([str(chrome), URL])
        elif '--firefox' in sys.argv and firefox.is_file():
            subprocess.Popen([str(firefox), URL])
        else:
            webbrowser.open(URL)
    if server:
        print('Choose Play offline. Keep this window open. Press Ctrl+C to stop.', flush=True)
        try:
            while worker.is_alive():
                worker.join(1)
        except KeyboardInterrupt:
            server.shutdown()
            server.server_close()

if __name__ == '__main__':
    main()
