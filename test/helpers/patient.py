"""(2.77.0) A page that is waited for as a player waits: every pause in a test also lasts until the loading screen has lifted (this machine draws in software: a map takes 5 to 25 seconds, and nothing
answers a key behind that screen). And a button of the dock is pressed where it is: on the bar, or in its More tray."""
import atexit, os, subprocess
from playwright.sync_api import Page
atexit.register(lambda: subprocess.run(['pkill', '-KILL', '-P', str(os.getpid())]))  # a check that fails half way left its server running, and the next test talked to that one
_wait = Page.wait_for_timeout
UP = "() => { const b = document.getElementById('boot'); return !b || b.classList.contains('gone') || getComputedStyle(b).display === 'none'; }"
def wait(self, ms):
    _wait(self, ms)
    try:
        if not self.evaluate(UP): self.wait_for_function(UP, timeout=120000); _wait(self, min(ms, 900))
    except Exception: pass
Page.wait_for_timeout = wait
def dock(pg, sel):
    if not pg.is_visible(sel): pg.click('#btn-more'); _wait(pg, 250)
    pg.click(sel)
