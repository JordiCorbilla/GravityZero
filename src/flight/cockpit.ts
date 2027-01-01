import { World } from './model';
import { objective } from './economy';

type Screen = 'menu' | 'play' | 'paused' | 'inventory' | 'map' | 'journal' | 'settings' | 'lost' | 'won' | 'dock';

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
.gz-root{position:fixed;inset:0;font-family:'Segoe UI',system-ui,sans-serif;color:#c8dce8;overflow:hidden;z-index:1;pointer-events:none}
.gz-screen{display:none;position:absolute;inset:0;pointer-events:auto;flex-direction:column;align-items:center;justify-content:center;background:rgba(8,12,28,0.92)}
.gz-screen.active{display:flex}
.gz-overlay{position:absolute;inset:0;pointer-events:none;z-index:2}
.gz-hud{position:absolute;top:12px;left:12px;right:12px;display:flex;flex-wrap:wrap;gap:8px;pointer-events:none;font-size:13px}
.gz-hud-panel{background:rgba(10,16,40,0.85);border:1px solid rgba(0,200,255,0.25);border-radius:6px;padding:8px 12px;min-width:120px}
.gz-bar-wrap{height:8px;background:rgba(0,40,60,0.6);border-radius:4px;margin-top:3px;overflow:hidden;border:1px solid rgba(0,200,255,0.15)}
.gz-bar{height:100%;border-radius:4px;transition:width 0.15s}
.gz-bar-hull{background:linear-gradient(90deg,#ff4444,#44ff88)}
.gz-bar-shield{background:linear-gradient(90deg,#2266ff,#00ccff)}
.gz-bar-fuel{background:linear-gradient(90deg,#ff8800,#ffcc00)}
.gz-bar-energy{background:linear-gradient(90deg,#aa44ff,#44ddff)}
.gz-label{font-size:11px;color:#6ba8c8;text-transform:uppercase;letter-spacing:1px}
.gz-stat{font-size:13px;color:#e0f0ff;margin-top:2px}
.gz-msg{position:absolute;bottom:60px;left:50%;transform:translateX(-50%);background:rgba(10,16,40,0.9);border:1px solid rgba(0,200,255,0.3);border-radius:8px;padding:10px 20px;font-size:14px;color:#a0e0ff;pointer-events:none;text-align:center;max-width:90%;white-space:pre-line}
.gz-obj{position:absolute;top:12px;right:12px;background:rgba(10,16,40,0.85);border:1px solid rgba(255,170,0,0.3);border-radius:6px;padding:8px 12px;font-size:12px;color:#ffc860;max-width:260px;pointer-events:none}
.gz-wordmark{font-size:clamp(36px,8vw,72px);letter-spacing:0.3em;text-transform:uppercase;color:#e0f4ff;text-shadow:0 0 30px rgba(0,180,255,0.5),0 0 60px rgba(0,120,255,0.2);margin-bottom:30px;font-weight:300}
.gz-btn{pointer-events:auto;background:rgba(0,140,200,0.15);border:1px solid rgba(0,200,255,0.4);color:#b0e8ff;padding:12px 28px;margin:6px;border-radius:6px;font-size:15px;cursor:pointer;letter-spacing:1px;transition:all 0.15s}
.gz-btn:hover{background:rgba(0,180,255,0.3);border-color:#00ccff;color:#fff}
.gz-btn-amber{border-color:rgba(255,170,0,0.5);color:#ffc860;background:rgba(255,140,0,0.1)}
.gz-btn-amber:hover{background:rgba(255,160,0,0.25);border-color:#ffaa00}
.gz-btn-red{border-color:rgba(255,60,60,0.5);color:#ff8888;background:rgba(255,40,40,0.1)}
.gz-btn-red:hover{background:rgba(255,60,60,0.25);border-color:#ff4444}
.gz-panel{background:rgba(8,14,36,0.95);border:1px solid rgba(0,180,255,0.2);border-radius:10px;padding:20px;max-width:500px;width:90%;max-height:80vh;overflow-y:auto}
.gz-panel h2{color:#60d0ff;font-size:18px;margin-bottom:12px;letter-spacing:2px;text-transform:uppercase;border-bottom:1px solid rgba(0,180,255,0.2);padding-bottom:8px}
.gz-panel p,.gz-panel li{font-size:13px;line-height:1.6;color:#90b8d0;margin-bottom:6px}
.gz-panel ul{list-style:none;padding:0}
.gz-cargo-row{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(0,100,150,0.15)}
.gz-dock-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.gz-controls{font-size:12px;color:#607890;line-height:1.8}
.gz-controls kbd{background:rgba(0,80,120,0.3);padding:2px 6px;border-radius:3px;border:1px solid rgba(0,150,200,0.3);color:#80c0e0;font-family:monospace}
.gz-touch{position:absolute;bottom:10px;left:10px;display:flex;gap:6px;pointer-events:auto;z-index:10}
.gz-touch-r{position:absolute;bottom:10px;right:10px;display:flex;gap:6px;pointer-events:auto;z-index:10}
.gz-tbtn{width:50px;height:50px;border-radius:50%;background:rgba(0,140,200,0.2);border:1px solid rgba(0,200,255,0.3);color:#80d0ff;font-size:18px;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;-webkit-user-select:none}
.gz-tbtn:active{background:rgba(0,200,255,0.4)}
.gz-map-dot{position:absolute;width:6px;height:6px;border-radius:50%;pointer-events:auto;cursor:pointer}
.gz-map-area{position:relative;width:90%;max-width:500px;aspect-ratio:1;background:rgba(4,8,20,0.9);border:1px solid rgba(0,150,255,0.2);border-radius:8px;margin-top:10px}
.gz-mission-item{padding:6px 0;border-bottom:1px solid rgba(0,100,150,0.15);font-size:13px}
.gz-mission-done{color:#44ff88;text-decoration:line-through}
.gz-mission-pending{color:#ffc860}
`;

function injectCSS(): void {
  if (document.getElementById('gz-css')) return;
  const s = document.createElement('style');
  s.id = 'gz-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}

export function createUI(
  root: HTMLElement,
  get: () => World,
  command: (action: string) => void,
  keys: Set<string>
): (screen: string) => void {
  injectCSS();

  let currentScreen = '';
  let lastDocked = false;
  let hudEl: HTMLElement | null = null;
  let msgEl: HTMLElement | null = null;
  let objEl: HTMLElement | null = null;
  let touchL: HTMLElement | null = null;
  let touchR: HTMLElement | null = null;

  const container = document.createElement('div');
  container.className = 'gz-root';
  root.appendChild(container);

  // Screens
  const screens: Record<string, HTMLElement> = {};

  function makeScreen(id: string): HTMLElement {
    const el = document.createElement('div');
    el.className = 'gz-screen';
    el.dataset.screen = id;
    container.appendChild(el);
    screens[id] = el;
    return el;
  }

  // Menu screen
  const menuScr = makeScreen('menu');
  const wm = document.createElement('div');
  wm.className = 'gz-wordmark';
  wm.textContent = 'GRAVITY ZERO';
  menuScr.appendChild(wm);
  const btnNew = document.createElement('button');
  btnNew.id = 'new-game';
  btnNew.className = 'gz-btn';
  btnNew.textContent = 'NEW GAME';
  btnNew.addEventListener('click', () => command('new'));
  menuScr.appendChild(btnNew);
  const btnCont = document.createElement('button');
  btnCont.id = 'continue-game';
  btnCont.className = 'gz-btn gz-btn-amber';
  btnCont.textContent = 'CONTINUE';
  btnCont.style.display = 'none';
  btnCont.addEventListener('click', () => command('continue'));
  menuScr.appendChild(btnCont);
  const btnSetMenu = document.createElement('button');
  btnSetMenu.className = 'gz-btn';
  btnSetMenu.textContent = 'SETTINGS';
  btnSetMenu.addEventListener('click', () => command('settings'));
  menuScr.appendChild(btnSetMenu);

  // Play overlay (HUD)
  const playOverlay = document.createElement('div');
  playOverlay.className = 'gz-overlay';
  playOverlay.id = 'play-overlay';
  container.appendChild(playOverlay);

  hudEl = document.createElement('div');
  hudEl.id = 'hud';
  hudEl.className = 'gz-hud';
  hudEl.style.display = 'none';
  playOverlay.appendChild(hudEl);

  msgEl = document.createElement('div');
  msgEl.className = 'gz-msg';
  msgEl.style.display = 'none';
  playOverlay.appendChild(msgEl);

  objEl = document.createElement('div');
  objEl.className = 'gz-obj';
  objEl.style.display = 'none';
  playOverlay.appendChild(objEl);

  // Touch controls
  touchL = document.createElement('div');
  touchL.className = 'gz-touch';
  touchL.style.display = 'none';
  const tLeft = makeTouchBtn('\u21BA', 'KeyA');
  const tRight = makeTouchBtn('\u21BB', 'KeyD');
  const tThrust = makeTouchBtn('\u25B2', 'KeyW');
  touchL.appendChild(tLeft);
  touchL.appendChild(tRight);
  touchL.appendChild(tThrust);
  playOverlay.appendChild(touchL);

  touchR = document.createElement('div');
  touchR.className = 'gz-touch-r';
  touchR.style.display = 'none';
  const tFire = makeTouchBtn('\u25CF', 'Space');
  const tInteract = makeTouchBtn('E', 'KeyE');
  const tMenu = makeTouchBtn('\u2630', 'Escape');
  touchR.appendChild(tFire);
  touchR.appendChild(tInteract);
  touchR.appendChild(tMenu);
  playOverlay.appendChild(touchR);

  function makeTouchBtn(label: string, code: string): HTMLElement {
    const btn = document.createElement('div');
    btn.className = 'gz-tbtn';
    btn.textContent = label;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.add(code); });
    btn.addEventListener('pointerup', (e) => { e.preventDefault(); keys.delete(code); });
    btn.addEventListener('pointerleave', () => { keys.delete(code); });
    return btn;
  }

  // Paused screen
  const pauseScr = makeScreen('paused');
  const pausePanel = document.createElement('div');
  pausePanel.className = 'gz-panel';
  pausePanel.id = 'pause';
  const pH2 = document.createElement('h2');
  pH2.textContent = 'PAUSED';
  pausePanel.appendChild(pH2);
  addBtn(pausePanel, 'RESUME', () => command('resume'));
  addBtn(pausePanel, 'SETTINGS', () => command('settings'));
  addBtn(pausePanel, 'MAIN MENU', () => command('menu'), 'gz-btn-amber');
  pauseScr.appendChild(pausePanel);

  // Inventory screen
  const invScr = makeScreen('inventory');
  const invPanel = document.createElement('div');
  invPanel.className = 'gz-panel';
  invPanel.id = 'inventory';
  const iH2 = document.createElement('h2');
  iH2.textContent = 'CARGO HOLD';
  invPanel.appendChild(iH2);
  const cargoList = document.createElement('div');
  cargoList.id = 'cargo-list';
  invPanel.appendChild(cargoList);
  addBtn(invPanel, 'CLOSE', () => command('pause'));
  invScr.appendChild(invPanel);

  // Map screen
  const mapScr = makeScreen('map');
  const mapPanel = document.createElement('div');
  mapPanel.className = 'gz-panel';
  mapPanel.id = 'map';
  const mH2 = document.createElement('h2');
  mH2.textContent = 'NAVIGATION MAP';
  mapPanel.appendChild(mH2);
  const mapArea = document.createElement('div');
  mapArea.className = 'gz-map-area';
  mapArea.id = 'map-area';
  mapPanel.appendChild(mapArea);
  addBtn(mapPanel, 'CLOSE', () => command('pause'));
  mapScr.appendChild(mapPanel);

  // Journal screen
  const jourScr = makeScreen('journal');
  const jourPanel = document.createElement('div');
  jourPanel.className = 'gz-panel';
  jourPanel.id = 'journal';
  const jH2 = document.createElement('h2');
  jH2.textContent = 'MISSION JOURNAL';
  jourPanel.appendChild(jH2);
  const missionList = document.createElement('div');
  missionList.id = 'mission-list';
  jourPanel.appendChild(missionList);
  addBtn(jourPanel, 'CLOSE', () => command('pause'));
  jourScr.appendChild(jourPanel);

  // Settings screen
  const setScr = makeScreen('settings');
  const setPanel = document.createElement('div');
  setPanel.className = 'gz-panel';
  setPanel.id = 'settings';
  const sH2 = document.createElement('h2');
  sH2.textContent = 'SETTINGS';
  setPanel.appendChild(sH2);
  addBtn(setPanel, 'TOGGLE ASSIST', () => command('assist'));
  addBtn(setPanel, 'MUTE AUDIO', () => command('mute'));
  addBtn(setPanel, 'BACK', () => command('pause'), 'gz-btn-amber');
  const ctrlDiv = document.createElement('div');
  ctrlDiv.className = 'gz-controls';
  ctrlDiv.innerHTML = `<h2 style="margin-top:16px">CONTROLS</h2>
<p><kbd>W</kbd> Thrust &nbsp; <kbd>S</kbd> Reverse</p>
<p><kbd>A</kbd>/<kbd>D</kbd> Rotate</p>
<p><kbd>Space</kbd> Fire</p>
<p><kbd>E</kbd> Interact / Dock / Mine</p>
<p><kbd>I</kbd> Inventory &nbsp; <kbd>M</kbd> Map &nbsp; <kbd>J</kbd> Journal</p>
<p><kbd>F</kbd> Toggle Assist</p>
<p><kbd>Esc</kbd> Pause / Close panels</p>
<p><kbd>Scroll</kbd> Zoom</p>`;
  setPanel.appendChild(ctrlDiv);
  setScr.appendChild(setPanel);

  // Lost screen
  const lostScr = makeScreen('lost');
  const lostPanel = document.createElement('div');
  lostPanel.className = 'gz-panel';
  lostPanel.id = 'lost';
  const lH2 = document.createElement('h2');
  lH2.textContent = 'SHIP DESTROYED';
  lH2.style.color = '#ff4444';
  lostPanel.appendChild(lH2);
  const lostMsg = document.createElement('p');
  lostMsg.id = 'lost-msg';
  lostPanel.appendChild(lostMsg);
  addBtn(lostPanel, 'NEW GAME', () => command('new'), 'gz-btn-red');
  addBtn(lostPanel, 'MAIN MENU', () => command('menu'));
  lostScr.appendChild(lostPanel);

  // Won screen
  const wonScr = makeScreen('won');
  const wonPanel = document.createElement('div');
  wonPanel.className = 'gz-panel';
  wonPanel.id = 'won';
  const wH2 = document.createElement('h2');
  wH2.textContent = 'MISSION COMPLETE';
  wH2.style.color = '#44ff88';
  wonPanel.appendChild(wH2);
  const wonMsg = document.createElement('p');
  wonMsg.id = 'won-msg';
  wonPanel.appendChild(wonMsg);
  addBtn(wonPanel, 'NEW GAME', () => command('new'), 'gz-btn-amber');
  addBtn(wonPanel, 'MAIN MENU', () => command('menu'));
  wonScr.appendChild(wonPanel);

  // Dock screen
  const dockScr = makeScreen('dock');
  const dockPanel = document.createElement('div');
  dockPanel.className = 'gz-panel';
  dockPanel.id = 'dock';
  const dH2 = document.createElement('h2');
  dH2.textContent = 'STATION DOCKED';
  dockPanel.appendChild(dH2);
  const dockMsg = document.createElement('p');
  dockMsg.id = 'dock-msg';
  dockMsg.style.color = '#ffc860';
  dockMsg.style.minHeight = '20px';
  dockPanel.appendChild(dockMsg);
  const dockStats = document.createElement('div');
  dockStats.id = 'dock-stats';
  dockStats.style.marginTop = '10px';
  dockStats.style.fontSize = '13px';
  dockPanel.appendChild(dockStats);
  const dockGrid = document.createElement('div');
  dockGrid.className = 'gz-dock-grid';
  addBtn(dockGrid, 'ACCEPT CONTRACT', () => command('accept'), 'gz-btn-amber');
  addBtn(dockGrid, 'SELL CARGO', () => command('sell'));
  addBtn(dockGrid, 'FUEL', () => command('fuel'));
  addBtn(dockGrid, 'REPAIR', () => command('repair'));
  addBtn(dockGrid, 'UPGRADE', () => command('upgrade'), 'gz-btn-amber');
  const btnJump = document.createElement('button');
  btnJump.id = 'accept';
  btnJump.className = 'gz-btn gz-btn-amber';
  btnJump.textContent = 'JUMP (WIN)';
  btnJump.style.gridColumn = '1 / -1';
  btnJump.addEventListener('click', () => command('jump'));
  dockGrid.appendChild(btnJump);
  dockPanel.appendChild(dockGrid);
  addBtn(dockPanel, 'UNDOCK', () => command('interact'), 'gz-btn-red');
  dockScr.appendChild(dockPanel);

  function addBtn(parent: HTMLElement, label: string, action: () => void, cls?: string): void {
    const btn = document.createElement('button');
    btn.className = 'gz-btn' + (cls ? ' ' + cls : '');
    btn.textContent = label;
    btn.addEventListener('click', action);
    parent.appendChild(btn);
  }

  function showScreen(name: string): void {
    for (const key of Object.keys(screens)) {
      screens[key].classList.toggle('active', key === name);
    }
    const isPlay = name === 'play' || name === 'dock';
    if (hudEl) hudEl.style.display = isPlay ? 'flex' : 'none';
    if (objEl) objEl.style.display = isPlay ? 'block' : 'none';
    if (touchL) touchL.style.display = isPlay ? 'flex' : 'none';
    if (touchR) touchR.style.display = isPlay ? 'flex' : 'none';
  }

  function buildHUD(w: World): void {
    if (!hudEl) return;
    hudEl.innerHTML = '';
    const panels = [
      { label: 'HULL', val: w.hull, max: 100, cls: 'gz-bar-hull' },
      { label: 'SHIELD', val: w.shield, max: 50, cls: 'gz-bar-shield' },
      { label: 'FUEL', val: w.fuel, max: 100, cls: 'gz-bar-fuel' },
      { label: 'ENERGY', val: w.energy, max: 100, cls: 'gz-bar-energy' }
    ];
    for (const p of panels) {
      const panel = document.createElement('div');
      panel.className = 'gz-hud-panel';
      const lbl = document.createElement('div');
      lbl.className = 'gz-label';
      lbl.textContent = p.label;
      panel.appendChild(lbl);
      const wrap = document.createElement('div');
      wrap.className = 'gz-bar-wrap';
      const bar = document.createElement('div');
      bar.className = 'gz-bar ' + p.cls;
      bar.style.width = Math.max(0, (p.val / p.max) * 100) + '%';
      wrap.appendChild(bar);
      panel.appendChild(wrap);
      const stat = document.createElement('div');
      stat.className = 'gz-stat';
      stat.textContent = `${Math.floor(p.val)}/${p.max}`;
      panel.appendChild(stat);
      hudEl.appendChild(panel);
    }
    // Credits & level
    const infoPanel = document.createElement('div');
    infoPanel.className = 'gz-hud-panel';
    infoPanel.innerHTML = `<div class="gz-label">CREDITS</div><div class="gz-stat">${Math.floor(w.credits)}</div><div class="gz-label" style="margin-top:4px">LEVEL</div><div class="gz-stat">${w.level}</div>`;
    hudEl.appendChild(infoPanel);
  }

  function updateHUDLive(w: World): void {
    if (!hudEl) return;
    const panels = hudEl.querySelectorAll('.gz-hud-panel');
    const bars = hudEl.querySelectorAll('.gz-bar');
    const stats = hudEl.querySelectorAll('.gz-stat');
    const vals = [w.hull, w.shield, w.fuel, w.energy];
    const maxes = [100, 50, 100, 100];
    for (let i = 0; i < bars.length && i < 4; i++) {
      (bars[i] as HTMLElement).style.width = Math.max(0, (vals[i] / maxes[i]) * 100) + '%';
    }
    for (let i = 0; i < stats.length && i < 4; i++) {
      stats[i].textContent = `${Math.floor(vals[i])}/${maxes[i]}`;
    }
    if (stats[4]) stats[4].textContent = `${Math.floor(w.credits)}`;
    if (stats[5]) stats[5].textContent = `${w.level}`;
  }

  function updateDockStats(w: World): void {
    const el = document.getElementById('dock-stats');
    if (!el) return;
    let html = `<div>Hull: ${Math.floor(w.hull)}/100 | Shield: ${Math.floor(w.shield)}/50</div>`;
    html += `<div>Fuel: ${Math.floor(w.fuel)}/100 | Credits: ${Math.floor(w.credits)}</div>`;
    html += `<div>Cargo: `;
    for (const k of Object.keys(w.cargo)) {
      if (w.cargo[k] > 0) html += `${k}:${w.cargo[k]} `;
    }
    html += `</div>`;
    el.innerHTML = html;
  }

  function updateCargoList(w: World): void {
    const el = document.getElementById('cargo-list');
    if (!el) return;
    let html = '';
    for (const k of Object.keys(w.cargo)) {
      html += `<div class="gz-cargo-row"><span>${k}</span><span>${w.cargo[k]}</span></div>`;
    }
    el.innerHTML = html;
  }

  function updateMap(w: World): void {
    const el = document.getElementById('map-area');
    if (!el) return;
    el.innerHTML = '';
    const range = 3000;
    for (const rock of w.rocks) {
      if (rock.amount <= 0) continue;
      const dot = document.createElement('div');
      dot.className = 'gz-map-dot';
      const px = ((rock.x + range) / (range * 2)) * 100;
      const py = ((rock.y + range) / (range * 2)) * 100;
      if (px < 0 || px > 100 || py < 0 || py > 100) continue;
      dot.style.left = px + '%';
      dot.style.top = py + '%';
      dot.style.background = rock.ore === 'iron' ? '#888' : rock.ore === 'titanium' ? '#aaa' : rock.ore === 'crystal' ? '#44ddff' : rock.ore === 'fuel' ? '#ffaa00' : '#ff44ff';
      dot.title = `${rock.ore} (${rock.amount})`;
      el.appendChild(dot);
    }
    for (const e of w.enemies) {
      const dot = document.createElement('div');
      dot.className = 'gz-map-dot';
      const px = ((e.x + range) / (range * 2)) * 100;
      const py = ((e.y + range) / (range * 2)) * 100;
      if (px < 0 || px > 100 || py < 0 || py > 100) continue;
      dot.style.left = px + '%';
      dot.style.top = py + '%';
      dot.style.background = '#ff4444';
      dot.title = 'Pirate';
      el.appendChild(dot);
    }
    // Station
    const sd = document.createElement('div');
    sd.className = 'gz-map-dot';
    sd.style.left = ((w.station.x + range) / (range * 2)) * 100 + '%';
    sd.style.top = ((w.station.y + range) / (range * 2)) * 100 + '%';
    sd.style.background = '#44ff88';
    sd.style.width = '10px';
    sd.style.height = '10px';
    sd.title = 'Station';
    el.appendChild(sd);
    // Player
    const pd = document.createElement('div');
    pd.className = 'gz-map-dot';
    pd.style.left = ((w.x + range) / (range * 2)) * 100 + '%';
    pd.style.top = ((w.y + range) / (range * 2)) * 100 + '%';
    pd.style.background = '#00ccff';
    pd.style.width = '8px';
    pd.style.height = '8px';
    pd.style.boxShadow = '0 0 6px #00ccff';
    pd.title = 'You';
    el.appendChild(pd);
  }

  function updateJournal(w: World): void {
    const el = document.getElementById('mission-list');
    if (!el) return;
    let html = '';
    if (!w.contract) {
      html += '<p style="color:#ffc860">No active contract. Dock at station and accept one.</p>';
    } else {
      const items = [
        { text: `Mine ${w.mission.mineTarget} ore`, done: w.mined >= w.mission.mineTarget },
        { text: `Destroy ${w.mission.killTarget} pirate(s)`, done: w.kills >= w.mission.killTarget },
        { text: `Earn credits (have ${Math.floor(w.credits)})`, done: w.credits >= 50 || w.level >= 2 },
        { text: `Upgrade to level ${w.mission.upgradeLevel}`, done: w.level >= w.mission.upgradeLevel },
        { text: 'Return home and Jump', done: false }
      ];
      for (const item of items) {
        html += `<div class="gz-mission-item ${item.done ? 'gz-mission-done' : 'gz-mission-pending'}">${item.done ? '\u2713' : '\u25CB'} ${item.text}</div>`;
      }
    }
    el.innerHTML = html;
  }

  function checkSave(): void {
    try {
      const text = localStorage.getItem('gravity-zero-v2');
      if (text) {
        btnCont.style.display = 'inline-block';
      } else {
        btnCont.style.display = 'none';
      }
    } catch {
      btnCont.style.display = 'none';
    }
  }

  checkSave();

  // Show menu screen immediately so #new-game is visible before first sync call
  showScreen('menu');
  currentScreen = 'menu';

  const sync = (screen: string): void => {
    const w = get();

    // Auto-detect dock screen
    if (w.docked && screen === 'play') {
      currentScreen = 'dock';
    } else if (!w.docked && screen === 'dock') {
      currentScreen = 'play';
    }

    if (screen !== currentScreen) {
      currentScreen = screen;
      showScreen(screen);
    }

    // Update message
    if (msgEl) {
      if (w.message && w.time - w.messageTime < 4) {
        msgEl.style.display = 'block';
        msgEl.textContent = w.message;
      } else {
        msgEl.style.display = 'none';
      }
    }

    // Update objective
    if (objEl && currentScreen === 'play') {
      objEl.textContent = objective(w);
    }

    // Live HUD updates
    if (currentScreen === 'play' || currentScreen === 'dock') {
      updateHUDLive(w);
    }

    // Dock stats live
    if (currentScreen === 'dock') {
      updateDockStats(w);
      const dm = document.getElementById('dock-msg');
      if (dm) dm.textContent = w.message;
    }

    // Inventory live
    if (currentScreen === 'inventory') {
      updateCargoList(w);
    }

    // Map live
    if (currentScreen === 'map') {
      updateMap(w);
    }

    // Journal live
    if (currentScreen === 'journal') {
      updateJournal(w);
    }

    // Lost/Won messages
    if (currentScreen === 'lost') {
      const lm = document.getElementById('lost-msg');
      if (lm) lm.textContent = w.message || 'Your ship was destroyed in combat.';
    }
    if (currentScreen === 'won') {
      const wm2 = document.getElementById('won-msg');
      if (wm2) wm2.textContent = w.message || 'You completed the mission and escaped!';
    }

    // Check save on menu
    if (currentScreen === 'menu') {
      checkSave();
    }
  };

  return sync;
}
