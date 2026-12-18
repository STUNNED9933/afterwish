// Only included by the desktop build. Keep the game's login handlers intact.
const menu=document.createElement('section');
menu.id='desktop-menu';
menu.innerHTML=`
  <h2>Choose your world</h2>
  <button type="button" class="primary big" id="play-local">Play on this PC</button>
  <p>Local characters stay in this app.</p>
  <button type="button" class="ghost big" id="play-live">Play online</button>
  <p>Use the same Afterwish account as on the web to continue your online characters.</p>
  <button type="button" class="link-btn" id="play-web">Open web account in browser</button>
  <button type="button" class="link-btn" id="move-saves">Import or export local characters</button>
  <small>F11 or Alt + Enter for fullscreen</small>`;
document.querySelector('#login-box').append(menu);
menu.querySelector('#move-saves').onclick=()=>document.querySelector('#btn-transfer').click();
document.querySelector('#transfer h2').textContent='Move local characters';
document.querySelector('#transfer .setting-desc').textContent='Export a file to move your characters, shared gold, shards and settings between this app and a browser.';
document.querySelectorAll('#transfer .transfer-h')[0].textContent='Export from this app';
document.querySelectorAll('#transfer .transfer-h')[1].textContent='Import into this app';
document.querySelectorAll('#transfer .transfer-h')[2].textContent='Backups in this app';
document.querySelectorAll('#transfer .setting-desc')[1].textContent='Import replaces this app’s local saves. Export a backup first.';
menu.querySelector('#play-local').onclick=()=>document.querySelector('#btn-explore').click();
menu.querySelector('#play-live').onclick=()=>window.open('https://afterwish.stunnedgames.net/');
menu.querySelector('#play-web').onclick=()=>window.open('https://afterwish.stunnedgames.net/#browser');
