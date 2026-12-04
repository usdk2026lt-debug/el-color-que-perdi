import Phaser from 'phaser';
import { MemoryArtFactory } from '../art/MemoryArtFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';

export interface LevelEntry {
  num: number;
  key: string;
  name: string;
  subtitle: string;
}

export const MICTLAN_LEVELS: LevelEntry[] = [
  { num: 1, key: 'Level1HouseScene', name: '1. La casa sin color', subtitle: 'Silencio y Despertar' },
  { num: 2, key: 'Level2AlleyScene', name: '2. Callejones de furia', subtitle: 'Enojo y Frustración' },
  { num: 3, key: 'Level3MilpaScene', name: '3. La Milpa de los Atajos', subtitle: 'Incertidumbre y Esperanza' },
  { num: 4, key: 'Level4RiverScene', name: '4. El río de lágrimas', subtitle: 'Tristeza Profunda' },
  { num: 5, key: 'Level5FestivalScene', name: '5. Festival de luz', subtitle: 'Aceptación y Despedida' }
];

// 100% Local Offline Font Stacks — ZERO external network or Google Fonts requests!
// Uses crisp native Windows Segoe UI / Trebuchet MS for UI & Consolas for counters.
const OVERLAY_CSS = `
  #ui-overlay {
    position: fixed;
    pointer-events: none;
    z-index: 30;
    overflow: hidden;
    font-family: 'Segoe UI', 'Trebuchet MS', system-ui, -apple-system, sans-serif;
    color: #fff8e7;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }
  .ui-interactive { pointer-events: auto; }
  .ui-mono-counter {
    font-family: 'Consolas', 'Courier New', monospace;
    font-weight: 700;
  }
  .ui-glass-box {
    background: rgba(12, 10, 26, 0.91);
    border: 1px solid rgba(251, 191, 36, 0.48);
    border-radius: 8px;
    box-shadow: 0 8px 26px rgba(0, 0, 0, 0.75);
    color: #fff8e7;
  }
  .ui-title-font {
    font-family: 'Palatino Linotype', 'Book Antiqua', 'Segoe UI', Georgia, serif;
    letter-spacing: 0.04em;
    font-weight: 700;
    text-shadow: 0 3px 14px rgba(245, 158, 11, 0.45), 0 2px 4px rgba(0, 0, 0, 0.95);
  }
  .ui-menu-btn {
    pointer-events: auto;
    cursor: pointer;
    font-family: 'Segoe UI', 'Trebuchet MS', system-ui, sans-serif;
    font-size: clamp(15px, 1.55vw, 20px);
    font-weight: 600;
    letter-spacing: 0.05em;
    color: #e2e8f0;
    background: rgba(18, 14, 38, 0.88);
    border: 1px solid rgba(251, 191, 36, 0.32);
    padding: 8px 24px;
    border-radius: 6px;
    transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    min-width: 230px;
    text-align: center;
  }
  .ui-menu-btn:hover,
  .ui-menu-btn.active {
    color: #fde047;
    background: rgba(59, 23, 102, 0.92);
    border-color: rgba(253, 224, 71, 0.9);
    box-shadow: 0 4px 14px rgba(251, 191, 36, 0.25);
  }
  .ui-hud-pill {
    background: rgba(12, 10, 26, 0.9);
    border: 1px solid rgba(251, 191, 36, 0.4);
    border-radius: 6px;
    padding: 5px 12px;
    display: flex;
    align-items: center;
    gap: 11px;
    font-size: clamp(14px, 1.3vw, 17px);
    font-weight: 600;
  }
  .ui-small-btn {
    pointer-events: auto;
    cursor: pointer;
    background: rgba(18, 14, 38, 0.9);
    border: 1px solid rgba(251, 191, 36, 0.4);
    color: #fff8e7;
    border-radius: 5px;
    padding: 4px 10px;
    font-family: 'Consolas', 'Courier New', monospace;
    font-size: clamp(12px, 1.15vw, 15px);
    font-weight: 700;
  }
  .ui-small-btn:hover {
    background: rgba(76, 29, 149, 0.9);
    border-color: #fde047;
  }
  .ui-world-prompt {
    position: absolute;
    transform: translate(-50%, -100%);
    background: rgba(12, 10, 26, 0.93);
    border: 1px solid rgba(253, 224, 71, 0.72);
    border-radius: 5px;
    padding: 4px 10px;
    font-size: clamp(13px, 1.2vw, 16px);
    font-weight: 600;
    color: #fde047;
    white-space: nowrap;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.75);
    pointer-events: none;
  }
  .ui-title-dock {
    background: rgba(12, 9, 28, 0.54);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    border: 1px solid rgba(251, 191, 36, 0.38);
    border-radius: 12px;
    padding: 14px 20px;
    box-shadow: 0 12px 34px rgba(0, 0, 0, 0.65);
  }
  .ui-title-btn {
    pointer-events: auto;
    cursor: pointer;
    font-family: 'Segoe UI', 'Trebuchet MS', system-ui, sans-serif;
    font-size: clamp(13px, 1.35vw, 17px);
    font-weight: 600;
    letter-spacing: 0.05em;
    color: #f1f5f9;
    background: rgba(19, 14, 42, 0.72);
    border: 1px solid rgba(251, 191, 36, 0.35);
    padding: 7px 22px;
    border-radius: 7px;
    min-width: 215px;
    text-align: center;
    transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, color 0.15s ease;
  }
  .ui-title-btn:hover,
  .ui-title-btn.active {
    color: #fef08a;
    background: linear-gradient(90deg, rgba(88, 28, 135, 0.88), rgba(154, 52, 18, 0.82));
    border-color: rgba(253, 224, 71, 0.95);
    transform: translateY(-1px) scale(1.02);
    box-shadow: 0 0 16px rgba(251, 191, 36, 0.32);
  }
  @keyframes polaroidEnter {
    0% { opacity: 0; transform: translateY(18px) scale(0.9) rotate(var(--rot, 0deg)); filter: brightness(1.85); }
    65% { opacity: 1; filter: brightness(1.25); }
    100% { opacity: 1; transform: translateY(0) scale(1) rotate(var(--rot, 0deg)); filter: brightness(1); }
  }
  @keyframes polaroidFloat {
    0%, 100% { transform: translateY(0px) rotate(var(--rot, 0deg)); }
    50% { transform: translateY(-4px) rotate(var(--rot, 0deg)); }
  }
  .ui-finale-polaroid {
    background: #fbf5e8;
    border: 1px solid #d6c5a9;
    border-radius: 4px;
    padding: 5px 5px 8px 5px;
    width: clamp(106px, 14.8vw, 188px);
    height: auto;
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.78), 0 0 18px rgba(251, 191, 36, 0.26);
    opacity: 0;
    animation:
      polaroidEnter 0.68s cubic-bezier(0.22, 1, 0.36, 1) var(--delay, 0s) forwards,
      polaroidFloat 3.6s ease-in-out calc(var(--delay, 0s) + 0.68s) infinite;
  }
  .ui-finale-polaroid img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 4 / 3;
    object-fit: contain;
    image-rendering: pixelated;
    image-rendering: crisp-edges;
    border: 1px solid #5c4738;
  }
  .ui-touch-btn {
    pointer-events: auto;
    user-select: none;
    -webkit-user-select: none;
    touch-action: none;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(15, 12, 32, 0.55);
    border: 1.5px solid rgba(251, 191, 36, 0.55);
    border-radius: 10px;
    color: #fff8e7;
    font-weight: 700;
    font-size: clamp(13px, 2.4vw, 18px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
  }
  .ui-touch-btn:active {
    background: rgba(245, 158, 11, 0.38);
    border-color: #fde047;
  }
`;

interface CachedHudRefs {
  photoSpan: HTMLSpanElement;
  heartsWrap: HTMLSpanElement;
  heartSpans: HTMLSpanElement[];
  petalSpan: HTMLSpanElement;
  skillsWrap: HTMLSpanElement;
  dashBar: HTMLSpanElement;
  pulseBar: HTMLSpanElement;
  debugBadge: HTMLSpanElement;
  muteBtn: HTMLButtonElement;
}

class DOMOverlayManager {
  private root: HTMLElement | null = null;
  private game: Phaser.Game | null = null;

  private hudLayer: HTMLDivElement | null = null;
  private hudRefs: CachedHudRefs | null = null;
  private touchControlsEl: HTMLDivElement | null = null;
  private quoteBox: HTMLDivElement | null = null;
  private thoughtBox: HTMLDivElement | null = null;
  private worldPromptEl: HTMLDivElement | null = null;
  private bannerBox: HTMLDivElement | null = null;
  private pauseModal: HTMLDivElement | null = null;
  private screenLayer: HTMLDivElement | null = null;

  private quoteInterval: number | null = null;
  private quoteTimeout: number | null = null;
  private thoughtTimeout: number | null = null;
  private introTypingTimer: number | null = null;

  // Strict Touch Controls Detection State:
  // - Always starts hidden (`display: none`).
  // - Shown ONLY after a real `touchstart` on `(pointer: coarse) and (hover: none)` AND zero physical keys pressed.
  // - Any physical `keydown` permanently disables touch controls for the entire session!
  private inputListenersBound = false;
  private realTouchConfirmed = false;
  private physicalKeyDetected = false;
  private activeGameplay = false;

  private ensureDomBootstrapped(): HTMLElement {
    // Remove any legacy external font link if present; 100% offline zero-network!
    document.getElementById('ui-overlay-fonts')?.remove();

    let styleEl = document.getElementById('ui-overlay-styles') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'ui-overlay-styles';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = OVERLAY_CSS;

    let overlay = document.getElementById('ui-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'ui-overlay';
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  public attach(game: Phaser.Game): void {
    this.game = game;
    this.root = this.ensureDomBootstrapped();
    this.root.innerHTML = '';
    this.hudRefs = null;

    this.screenLayer = document.createElement('div');
    this.screenLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    this.root.appendChild(this.screenLayer);

    this.hudLayer = document.createElement('div');
    this.hudLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;display:none;';
    this.root.appendChild(this.hudLayer);

    this.buildPersistentHudElements();

    this.worldPromptEl = document.createElement('div');
    this.worldPromptEl.className = 'ui-world-prompt';
    this.worldPromptEl.style.display = 'none';
    this.hudLayer.appendChild(this.worldPromptEl);

    this.quoteBox = document.createElement('div');
    this.quoteBox.className = 'ui-glass-box';
    this.quoteBox.style.cssText = `
      position:absolute; top:50px; left:50%; transform:translateX(-50%);
      width:min(84%, 660px); padding:12px 20px; display:none;
      transition: opacity 0.35s ease;
    `;
    this.hudLayer.appendChild(this.quoteBox);

    this.thoughtBox = document.createElement('div');
    this.thoughtBox.className = 'ui-glass-box';
    this.thoughtBox.style.cssText = `
      position:absolute; bottom:20px; left:50%; transform:translateX(-50%);
      width:min(82%, 620px); padding:12px 18px; display:none;
      border-color: rgba(192, 132, 252, 0.65);
    `;
    this.hudLayer.appendChild(this.thoughtBox);

    this.bannerBox = document.createElement('div');
    this.bannerBox.className = 'ui-glass-box';
    this.bannerBox.style.cssText = `
      position:absolute; top:50%; left:50%; transform:translate(-50%, -50%);
      padding:16px 26px; font-size:clamp(16px, 1.6vw, 20px); font-weight:500;
      text-align:center; display:none; border-color: rgba(168, 85, 247, 0.7);
    `;
    this.hudLayer.appendChild(this.bannerBox);

    this.pauseModal = document.createElement('div');
    this.pauseModal.style.cssText = `
      position:absolute; inset:0; background:rgba(6, 5, 14, 0.86);
      display:none; align-items:center; justify-content:center;
      pointer-events:auto; z-index:40;
    `;
    this.root.appendChild(this.pauseModal);

    this.buildTouchControlsOverlay();
    this.bindStrictInputModeListeners();

    const syncBounds = () => this.alignWithCanvas();
    window.addEventListener('resize', syncBounds);
    window.setInterval(syncBounds, 500);
    window.setTimeout(syncBounds, 50);

    GameState.on('state-updated', () => this.syncHud());
    GameState.on('mute-changed', () => this.syncHud());
    GameState.on('pause-changed', (paused: boolean) => this.renderPauseModal(paused));
    GameState.on('touch-mode-changed', () => this.syncTouchControlsVisibility());
    GameState.on('abuelita-quote', (quote: string) => this.showAbuelitaWhisper(quote));
    GameState.on('memory-thought', (p: { title: string; text: string }) =>
      this.showMemoryToast(p.title, p.text)
    );
  }

  private isGenuineCoarseTouchScreen(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(pointer: coarse) and (hover: none)').matches;
  }

  private bindStrictInputModeListeners(): void {
    if (this.inputListenersBound || typeof window === 'undefined') return;
    this.inputListenersBound = true;

    window.addEventListener(
      'touchstart',
      () => {
        if (this.physicalKeyDetected) return;
        if (this.isGenuineCoarseTouchScreen()) {
          this.realTouchConfirmed = true;
          GameState.isTouchDevice = true;
          this.syncTouchControlsVisibility();
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'keydown',
      () => {
        this.physicalKeyDetected = true;
        this.realTouchConfirmed = false;
        GameState.isTouchDevice = false;
        GameState.resetTouch();
        this.syncTouchControlsVisibility();
      },
      { capture: true }
    );
  }

  private buildTouchControlsOverlay(): void {
    if (!this.root) return;

    const wrap = document.createElement('div');
    wrap.id = 'ui-touch-controls';
    // Strictly hidden (`display:none`) at startup on ALL devices!
    wrap.style.cssText = 'position:absolute; inset:0; pointer-events:none; display:none; z-index:25;';

    const makeTouchBtn = (
      label: string,
      css: string,
      onDown: () => void,
      onUp: () => void
    ): HTMLButtonElement => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ui-touch-btn';
      btn.textContent = label;
      btn.style.cssText = `position:absolute; ${css}`;
      btn.addEventListener(
        'touchstart',
        (ev) => {
          ev.preventDefault();
          onDown();
        },
        { passive: false }
      );
      const release = (ev: TouchEvent) => {
        ev.preventDefault();
        onUp();
      };
      btn.addEventListener('touchend', release, { passive: false });
      btn.addEventListener('touchcancel', release, { passive: false });
      return btn;
    };

    // Left D-Pad
    wrap.appendChild(
      makeTouchBtn('◀', 'left:3%; bottom:12%; width:48px; height:48px;', () => (GameState.touch.left = true), () => (GameState.touch.left = false))
    );
    wrap.appendChild(
      makeTouchBtn('▶', 'left:15%; bottom:12%; width:48px; height:48px;', () => (GameState.touch.right = true), () => (GameState.touch.right = false))
    );
    wrap.appendChild(
      makeTouchBtn('▲', 'left:9%; bottom:25%; width:46px; height:44px;', () => (GameState.touch.up = true), () => (GameState.touch.up = false))
    );
    wrap.appendChild(
      makeTouchBtn('▼', 'left:9%; bottom:2%; width:46px; height:42px;', () => (GameState.touch.down = true), () => (GameState.touch.down = false))
    );

    // Right Action Buttons
    wrap.appendChild(
      makeTouchBtn(
        'Saltar',
        'right:3%; bottom:9%; width:64px; height:60px;',
        () => {
          GameState.touch.jumpHeld = true;
          GameState.touch.jumpJustPressed = true;
        },
        () => {
          GameState.touch.jumpHeld = false;
        }
      )
    );
    wrap.appendChild(
      makeTouchBtn('Impulso', 'right:14%; bottom:8%; width:58px; height:46px; font-size:12px;', () => (GameState.touch.dashJustPressed = true), () => {})
    );
    wrap.appendChild(
      makeTouchBtn('Luz', 'right:4%; bottom:26%; width:54px; height:44px; font-size:12px;', () => (GameState.touch.pulseJustPressed = true), () => {})
    );
    wrap.appendChild(
      makeTouchBtn('E', 'right:14%; bottom:25%; width:46px; height:42px;', () => (GameState.touch.inspectJustPressed = true), () => {})
    );

    this.touchControlsEl = wrap;
    this.root.appendChild(wrap);
  }

  public syncTouchControlsVisibility(): void {
    if (!this.touchControlsEl) return;

    const shouldShow =
      this.activeGameplay &&
      !GameState.paused &&
      GameState.touchControlsMode === 'auto' &&
      this.realTouchConfirmed &&
      !this.physicalKeyDetected &&
      this.isGenuineCoarseTouchScreen();

    if (shouldShow) {
      this.touchControlsEl.style.display = 'block';
    } else {
      if (this.touchControlsEl.style.display !== 'none') {
        GameState.resetTouch();
      }
      this.touchControlsEl.style.display = 'none';
    }
  }

  /**
   * Builds the HUD DOM tree ONCE so `syncHud()` mutates properties in O(1) without `innerHTML` lag!
   */
  private buildPersistentHudElements(): void {
    if (!this.hudLayer) return;

    const topBar = document.createElement('div');
    topBar.id = 'ui-hud-topbar';
    topBar.style.cssText = `
      position:absolute; top:10px; left:12px; right:12px;
      display:flex; justify-content:space-between; align-items:center;
    `;

    const leftPill = document.createElement('div');
    leftPill.className = 'ui-hud-pill';

    const photoSpan = document.createElement('span');
    photoSpan.className = 'ui-mono-counter';
    photoSpan.style.color = '#fde047';

    const heartsWrap = document.createElement('span');
    heartsWrap.style.cssText = 'display:inline-flex;gap:4px;margin-left:4px;';
    const heartSpans: HTMLSpanElement[] = [0, 1, 2].map(() => {
      const s = document.createElement('span');
      s.textContent = '♥';
      s.style.cssText = 'font-size:1.15em;text-shadow:0 0 6px rgba(168,85,247,0.45);';
      heartsWrap.appendChild(s);
      return s;
    });

    const petalSpan = document.createElement('span');
    petalSpan.className = 'ui-mono-counter';
    petalSpan.style.cssText = 'color:#fbbf24;font-size:0.92em;';

    const skillsWrap = document.createElement('span');
    skillsWrap.style.cssText = 'display:inline-flex;align-items:center;gap:10px;';

    const makeBar = (label: string, color: string) => {
      const wrap = document.createElement('span');
      wrap.style.cssText = `display:inline-flex;align-items:center;gap:5px;font-size:0.85em;color:${color};`;
      wrap.appendChild(document.createTextNode(label));
      const track = document.createElement('span');
      track.style.cssText =
        'width:32px;height:6px;background:#1e293b;border-radius:3px;overflow:hidden;display:inline-block;';
      const fill = document.createElement('span');
      fill.style.cssText = `display:block;height:100%;width:100%;background:${color};`;
      track.appendChild(fill);
      wrap.appendChild(track);
      skillsWrap.appendChild(wrap);
      return fill;
    };

    const dashBar = makeBar('Dash', '#60a5fa');
    const pulseBar = makeBar('Luz', '#fde047');

    leftPill.appendChild(photoSpan);
    leftPill.appendChild(heartsWrap);
    leftPill.appendChild(petalSpan);
    leftPill.appendChild(skillsWrap);

    const rightGroup = document.createElement('div');
    rightGroup.style.cssText = 'display:flex;gap:8px;align-items:center;';

    const debugBadge = document.createElement('span');
    debugBadge.className = 'ui-mono-counter';
    debugBadge.style.cssText =
      'background:#15803d;color:#fff;padding:2px 7px;border-radius:4px;font-size:0.8em;display:none;';
    debugBadge.textContent = 'F1 HITBOX ON';

    const muteBtn = document.createElement('button');
    muteBtn.id = 'hud-mute-btn';
    muteBtn.className = 'ui-small-btn';
    muteBtn.onclick = () => GameState.toggleMute();

    const pauseBtn = document.createElement('button');
    pauseBtn.id = 'hud-pause-btn';
    pauseBtn.className = 'ui-small-btn';
    pauseBtn.textContent = '⏸ P';
    pauseBtn.onclick = () => GameState.togglePause();

    rightGroup.appendChild(debugBadge);
    rightGroup.appendChild(muteBtn);
    rightGroup.appendChild(pauseBtn);

    topBar.appendChild(leftPill);
    topBar.appendChild(rightGroup);
    this.hudLayer.appendChild(topBar);

    this.hudRefs = {
      photoSpan,
      heartsWrap,
      heartSpans,
      petalSpan,
      skillsWrap,
      dashBar,
      pulseBar,
      debugBadge,
      muteBtn
    };
  }

  private alignWithCanvas(): void {
    if (!this.root || !this.game || !this.game.canvas) return;
    const rect = this.game.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.root.style.left = `${Math.round(rect.left)}px`;
      this.root.style.top = `${Math.round(rect.top)}px`;
      this.root.style.width = `${Math.round(rect.width)}px`;
      this.root.style.height = `${Math.round(rect.height)}px`;
    }
  }

  public clearScreenLayer(): void {
    if (this.introTypingTimer !== null) {
      window.clearInterval(this.introTypingTimer);
      this.introTypingTimer = null;
    }
    if (this.screenLayer) {
      this.screenLayer.innerHTML = '';
      this.screenLayer.style.pointerEvents = 'none';
    }
    this.hideWorldPrompt();
    this.hideBanner();
  }

  public setHudVisible(visible: boolean): void {
    this.activeGameplay = visible;
    this.syncTouchControlsVisibility();

    if (!this.hudLayer) return;
    this.hudLayer.style.display = visible ? 'block' : 'none';
    if (!visible) {
      this.hideWorldPrompt();
      if (this.quoteBox) this.quoteBox.style.display = 'none';
      if (this.thoughtBox) this.thoughtBox.style.display = 'none';
    } else {
      this.syncHud();
    }
  }

  public renderTitleScreen(callbacks: {
    onStart: () => void;
    onSelectLevel: (num: number, key: string) => void;
  }): {
    setSelected: (idx: number) => void;
    openControls: () => void;
    openLevels: () => void;
    openCredits: () => void;
    closeSubmodals: () => void;
    getMode: () => 'main' | 'controls' | 'levels' | 'credits';
    setLevelCursor: (idx: number) => void;
  } {
    this.setHudVisible(false);
    this.clearScreenLayer();
    if (!this.screenLayer) {
      return {
        setSelected: () => {},
        openControls: () => {},
        openLevels: () => {},
        openCredits: () => {},
        closeSubmodals: () => {},
        getMode: () => 'main',
        setLevelCursor: () => {}
      };
    }

    let mode: 'main' | 'controls' | 'levels' | 'credits' = 'main';
    let mainIdx = 0;
    let lvlIdx = 0;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position:absolute; inset:0; display:flex; flex-direction:column;
      align-items:center; justify-content:space-between; padding: 3.5% 5% 2.6%;
      pointer-events:none;
    `;

    // Ornamental Header with Marigold & Candle Motif + Soft Golden Title Glow
    const header = document.createElement('div');
    header.style.cssText = 'text-align:center; margin-top:0.5%;';
    header.innerHTML = `
      <div style="display:inline-flex; align-items:center; gap:10px; color:#fb923c; font-size:clamp(12px, 1.2vw, 15px); letter-spacing:0.18em; margin-bottom:2px;">
        <span>─── ❀</span>
        <span style="color:#fef08a; text-shadow:0 0 10px rgba(253,224,71,0.8);">🕯</span>
        <span>❀ ───</span>
      </div>
      <h1 class="ui-title-font" style="
        font-size:clamp(28px, 4.4vw, 54px);
        color:#fef08a;
        margin:0 0 3px 0;
        text-shadow: 0 0 22px rgba(251, 191, 36, 0.55), 0 3px 8px rgba(0, 0, 0, 0.95);
      ">
        El Color Que Perdí
      </h1>
      <p style="font-size:clamp(13px, 1.3vw, 17px); color:#e2e8f0; font-weight:500; letter-spacing:0.06em; text-shadow:0 2px 6px rgba(0,0,0,0.9);">
        Un viaje por los 5 senderos del Mictlán
      </p>
    `;

    // Translucent Blurred Menu Dock positioned on the right-center so Emiliano & Chispa shine on the left!
    const middleRow = document.createElement('div');
    middleRow.style.cssText =
      'width:100%; display:flex; justify-content:flex-end; align-items:center; padding-right:3%;';

    const menuCol = document.createElement('div');
    menuCol.className = 'ui-title-dock';
    menuCol.style.cssText = 'display:flex; flex-direction:column; gap:8px;';

    const labels = ['Comenzar Viaje', 'Seleccionar Nivel', 'Controles', 'Créditos'];
    const btns: HTMLButtonElement[] = labels.map((lbl, idx) => {
      const b = document.createElement('button');
      b.className = 'ui-title-btn';
      b.textContent = lbl;
      b.onmouseenter = () => {
        mainIdx = idx;
        refreshMain();
      };
      b.onclick = () => {
        SoundManager.unlock();
        if (idx === 0) callbacks.onStart();
        else if (idx === 1) showLevels();
        else if (idx === 2) showControls();
        else showCredits();
      };
      menuCol.appendChild(b);
      return b;
    });
    middleRow.appendChild(menuCol);

    const footer = document.createElement('div');
    footer.style.cssText =
      'text-align:center; line-height:1.4; text-shadow:0 2px 6px rgba(0,0,0,0.95);';
    footer.innerHTML = `
      <div style="font-size:clamp(11px, 1.05vw, 14px); color:#e2e8f0; font-weight:500;">
        Ingeniería en Diseño • Cabrera Daza Brisa Isamar &amp; Chávez Navarrete Dulce Yaireth
      </div>
      <div style="font-size:clamp(11px, 0.98vw, 13px); color:#cbd5e1;">
        ↑/↓ + Enter o Clic  •  [M] Audio  •  [F11] Pantalla Completa
      </div>
    `;

    const modalWrap = document.createElement('div');
    modalWrap.style.cssText = `
      position:absolute; inset:0; background:rgba(7, 6, 16, 0.84);
      backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
      display:none; align-items:center; justify-content:center;
      pointer-events:auto; padding:20px;
    `;

    wrapper.appendChild(header);
    wrapper.appendChild(middleRow);
    wrapper.appendChild(footer);
    this.screenLayer.appendChild(wrapper);
    this.screenLayer.appendChild(modalWrap);

    const refreshMain = () => {
      btns.forEach((b, i) => {
        b.classList.toggle('active', i === mainIdx);
        b.textContent = i === mainIdx ? `✦ ${labels[i]} ✦` : labels[i];
      });
    };

    const closeSubmodals = () => {
      mode = 'main';
      modalWrap.style.display = 'none';
    };

    const showControls = () => {
      mode = 'controls';
      SoundManager.playUiConfirm();
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <div class="ui-glass-box" style="max-width:580px; width:92%; padding:22px 28px;">
          <h2 class="ui-title-font" style="font-size:clamp(18px, 2.2vw, 26px); color:#fde047; text-align:center; margin-bottom:14px;">
            Controles del Viaje
          </h2>
          <div style="display:grid; grid-template-columns:auto 1fr; gap:8px 18px; font-size:clamp(13px, 1.3vw, 16px); line-height:1.45;">
            <strong style="color:#fde047;">WASD / Flechas</strong><span>Mover a Emiliano</span>
            <strong style="color:#fde047;">Espacio / Z</strong><span>Saltar (altura variable) e interactuar</span>
            <strong style="color:#60a5fa;">Shift / K</strong><span>Dash con invulnerabilidad (180ms i-frames)</span>
            <strong style="color:#fbbf24;">X / J</strong><span>Pulso de Luz de Chispa (aturde Sombras 2.2s)</span>
            <strong style="color:#c084fc;">E</strong><span>Inspeccionar recuerdos, altares y detalles</span>
            <strong style="color:#cbd5e1;">P / M / F11</strong><span>Pausa / Silenciar audio / Pantalla completa</span>
          </div>
          <div style="text-align:center; margin-top:16px;">
            <button id="ctrl-close-btn" class="ui-title-btn" style="min-width:180px;">Volver (ESC)</button>
          </div>
        </div>
      `;
      document.getElementById('ctrl-close-btn')?.addEventListener('click', () => {
        SoundManager.playUiMove();
        closeSubmodals();
      });
    };

    const showCredits = () => {
      mode = 'credits';
      SoundManager.playUiConfirm();
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <div class="ui-glass-box" style="max-width:540px; width:92%; padding:24px 28px; text-align:center;">
          <div style="color:#fb923c; font-size:14px; letter-spacing:0.2em; margin-bottom:4px;">❀ 🕯 ❀</div>
          <h2 class="ui-title-font" style="font-size:clamp(19px, 2.3vw, 28px); color:#fde047; margin-bottom:8px;">
            El Color Que Perdí
          </h2>
          <p style="font-size:clamp(13px, 1.3vw, 16px); color:#fbbf24; font-weight:600; margin-bottom:14px;">
            Ingeniería en Diseño
          </p>
          <div style="background:rgba(30, 20, 56, 0.72); border:1px solid rgba(251,191,36,0.3); border-radius:8px; padding:12px 18px; margin-bottom:14px;">
            <div style="font-size:clamp(11px, 1.1vw, 13px); color:#cbd5e1; text-transform:uppercase; letter-spacing:0.1em; margin-bottom:6px;">
              Dirección, Arte y Desarrollo
            </div>
            <div style="font-size:clamp(15px, 1.5vw, 19px); color:#fff8e7; font-weight:600; line-height:1.6;">
              <div>Cabrera Daza Brisa Isamar</div>
              <div>Chávez Navarrete Dulce Yaireth</div>
            </div>
          </div>
          <p style="font-size:clamp(12px, 1.15vw, 14px); color:#cbd5e1; font-style:italic; margin-bottom:16px;">
            “En memoria de quienes siguen iluminando nuestro camino cada noviembre.”
          </p>
          <button id="cred-close-btn" class="ui-title-btn" style="min-width:180px;">Volver (ESC)</button>
        </div>
      `;
      document.getElementById('cred-close-btn')?.addEventListener('click', () => {
        SoundManager.playUiMove();
        closeSubmodals();
      });
    };

    let lvlButtons: HTMLButtonElement[] = [];
    const refreshLevels = () => {
      lvlButtons.forEach((b, i) => b.classList.toggle('active', i === lvlIdx));
    };

    const showLevels = () => {
      mode = 'levels';
      SoundManager.playUiConfirm();
      modalWrap.style.display = 'flex';
      modalWrap.innerHTML = `
        <div class="ui-glass-box" style="max-width:560px; width:92%; padding:22px 26px;">
          <h2 class="ui-title-font" style="font-size:clamp(18px, 2.1vw, 25px); color:#fde047; text-align:center; margin-bottom:14px;">
            Seleccionar Sendero del Mictlán
          </h2>
          <div id="lvl-list" style="display:flex; flex-direction:column; gap:8px;"></div>
          <div style="text-align:center; margin-top:14px;">
            <button id="lvl-close-btn" class="ui-small-btn">Volver (ESC)</button>
          </div>
        </div>
      `;
      const list = document.getElementById('lvl-list')!;
      lvlButtons = MICTLAN_LEVELS.map((l, idx) => {
        const b = document.createElement('button');
        b.className = 'ui-menu-btn';
        b.style.cssText =
          'display:flex; justify-content:space-between; width:100%; font-size:clamp(14px, 1.3vw, 17px); padding:8px 16px;';
        b.innerHTML = `<span>${l.name}</span><span style="color:#94a3b8;font-weight:400;font-size:0.9em;">${l.subtitle}</span>`;
        b.onmouseenter = () => {
          lvlIdx = idx;
          refreshLevels();
        };
        b.onclick = () => callbacks.onSelectLevel(l.num, l.key);
        list.appendChild(b);
        return b;
      });
      refreshLevels();
      document.getElementById('lvl-close-btn')?.addEventListener('click', () => {
        SoundManager.playUiMove();
        closeSubmodals();
      });
    };

    refreshMain();

    return {
      setSelected: (idx: number) => {
        mainIdx = idx;
        refreshMain();
      },
      openControls: showControls,
      openLevels: showLevels,
      openCredits: showCredits,
      closeSubmodals,
      getMode: () => mode,
      setLevelCursor: (idx: number) => {
        lvlIdx = idx;
        refreshLevels();
      }
    };
  }

  public renderIntroSlide(
    slideIndex: number,
    totalSlides: number,
    text: string,
    onAdvance: () => void
  ): { finishTyping: () => boolean } {
    this.setHudVisible(false);
    if (this.introTypingTimer !== null) {
      window.clearInterval(this.introTypingTimer);
      this.introTypingTimer = null;
    }
    if (!this.screenLayer) return { finishTyping: () => false };

    this.screenLayer.style.pointerEvents = 'auto';

    let card = document.getElementById('ui-intro-card') as HTMLDivElement | null;
    let p = document.getElementById('ui-intro-text') as HTMLParagraphElement | null;
    let dots = document.getElementById('ui-intro-dots') as HTMLDivElement | null;

    if (!card || !p || !dots) {
      this.clearScreenLayer();
      this.screenLayer.style.pointerEvents = 'auto';

      card = document.createElement('div');
      card.id = 'ui-intro-card';
      card.className = 'ui-glass-box ui-interactive';
      card.style.cssText = `
        position:absolute; bottom:3.6%; left:50%; transform:translateX(-50%);
        width:min(88%, 740px); padding:13px 22px; cursor:pointer;
        background:rgba(10, 8, 22, 0.85); backdrop-filter:blur(4px);
      `;

      p = document.createElement('p');
      p.id = 'ui-intro-text';
      p.style.cssText =
        'font-size:clamp(14px, 1.48vw, 18px); line-height:1.48; font-weight:500; min-height:3.2em; transition:opacity 0.25s ease;';

      const bottomRow = document.createElement('div');
      bottomRow.style.cssText =
        'display:flex; justify-content:space-between; align-items:center; margin-top:8px;';

      dots = document.createElement('div');
      dots.id = 'ui-intro-dots';
      dots.style.cssText = 'display:flex; gap:8px;';

      const hint = document.createElement('span');
      hint.style.cssText = 'font-size:clamp(12px, 1.15vw, 14px); color:#fde047; font-weight:600;';
      hint.textContent = 'Continuar [Espacio / Clic] ▸';

      bottomRow.appendChild(dots);
      bottomRow.appendChild(hint);
      card.appendChild(p);
      card.appendChild(bottomRow);
      this.screenLayer.appendChild(card);
    }

    dots.innerHTML = '';
    for (let i = 0; i < totalSlides; i++) {
      const d = document.createElement('span');
      const active = i === slideIndex;
      d.style.cssText = `width:9px;height:9px;border-radius:50%;transition:all 0.3s ease;background:${
        active ? '#fde047' : '#475569'
      };box-shadow:${active ? '0 0 8px rgba(253,224,71,0.75)' : 'none'};`;
      dots.appendChild(d);
    }

    p.style.opacity = '0.35';
    p.textContent = '';
    window.requestAnimationFrame(() => {
      if (p) p.style.opacity = '1';
    });

    const textNode = p;
    let idx = 0;
    this.introTypingTimer = window.setInterval(() => {
      idx++;
      textNode.textContent = text.slice(0, idx);
      if (idx % 3 === 0) SoundManager.playVoiceBlip();
      if (idx >= text.length && this.introTypingTimer !== null) {
        window.clearInterval(this.introTypingTimer);
        this.introTypingTimer = null;
      }
    }, 22);

    const finishTyping = (): boolean => {
      if (idx < text.length) {
        if (this.introTypingTimer !== null) {
          window.clearInterval(this.introTypingTimer);
          this.introTypingTimer = null;
        }
        idx = text.length;
        textNode.textContent = text;
        return true;
      }
      return false;
    };

    card.onclick = () => {
      if (!finishTyping()) onAdvance();
    };

    return { finishTyping };
  }

  public renderMemoryReveal(
    title: string,
    caption: string,
    colorNote: string,
    onContinue: () => void
  ): void {
    this.setHudVisible(false);
    this.clearScreenLayer();
    if (!this.screenLayer) return;
    this.screenLayer.style.pointerEvents = 'auto';

    const topTitle = document.createElement('div');
    topTitle.style.cssText = 'position:absolute; top:5%; width:100%; text-align:center;';
    topTitle.innerHTML = `<h2 class="ui-title-font" style="font-size:clamp(18px, 2.3vw, 28px); color:#fde047;">${title}</h2>`;

    const card = document.createElement('div');
    card.className = 'ui-glass-box ui-interactive';
    card.style.cssText = `
      position:absolute; bottom:5%; left:50%; transform:translateX(-50%);
      width:min(88%, 700px); padding:14px 22px; text-align:center; cursor:pointer;
    `;
    card.innerHTML = `
      <div style="font-size:clamp(13px, 1.3vw, 16px); color:#fb923c; font-weight:600; margin-bottom:6px;">
        ✦ ${colorNote} ✦
      </div>
      <p style="font-size:clamp(15px, 1.55vw, 19px); line-height:1.5; color:#fff8e7; margin-bottom:10px;">
        ${caption}
      </p>
      <div style="font-size:clamp(12px, 1.15vw, 15px); color:#fde047; font-weight:600;">
        [ Espacio / Clic para continuar el viaje ▸ ]
      </div>
    `;
    card.onclick = onContinue;

    this.screenLayer.appendChild(topTitle);
    this.screenLayer.appendChild(card);
  }

  /**
   * Final Level 5 Gallery & Credits Overlay:
   * - Renders the 5 native `128x96` (`4:3` strict, ZERO distortion!) Polaroids with `image-rendering: pixelated`,
   *   artistic rotations (`-3deg`, `+2deg`, `0deg`, `-2deg`, `+3deg`), titles `Recuerdo I`..`Recuerdo V`,
   *   staggered golden-flash entrance & gentle floating motion, balanced cleanly above the Ofrenda & Credits!
   */
  public renderFinaleCredits(onReplay: () => void): void {
    this.setHudVisible(false);
    this.clearScreenLayer();
    if (!this.screenLayer) return;
    this.screenLayer.style.pointerEvents = 'auto';

    const rotations = ['-3deg', '2deg', '0deg', '-2deg', '3deg'];
    const labels = ['Recuerdo I', 'Recuerdo II', 'Recuerdo III', 'Recuerdo IV', 'Recuerdo V'];

    const galleryRow = document.createElement('div');
    galleryRow.id = 'finale-polaroid-gallery';
    galleryRow.style.cssText = `
      position:absolute; top:3.5%; left:50%; transform:translateX(-50%);
      width:min(96%, 1040px); display:flex; justify-content:center; align-items:flex-start;
      gap:clamp(8px, 1.3vw, 18px); pointer-events:none;
    `;

    for (let id = 1; id <= 5; id++) {
      const dataUrl = MemoryArtFactory.getClean4x3DataUrl(this.game, id);
      const item = document.createElement('div');
      item.className = 'ui-finale-polaroid';
      item.style.setProperty('--rot', rotations[id - 1]);
      item.style.setProperty('--delay', `${((id - 1) * 0.16).toFixed(2)}s`);
      item.innerHTML = `
        <img src="${dataUrl}" alt="${labels[id - 1]}" width="128" height="96" />
        <div style="
          text-align:center; margin-top:4px; font-family:'Palatino Linotype', 'Segoe UI', serif;
          font-size:clamp(10px, 0.95vw, 13px); font-weight:700; color:#451a03; letter-spacing:0.03em;
        ">
          ${labels[id - 1]}
        </div>
      `;
      galleryRow.appendChild(item);
    }

    const card = document.createElement('div');
    card.className = 'ui-glass-box ui-interactive';
    card.style.cssText = `
      position:absolute; bottom:3.2%; left:50%; transform:translateX(-50%);
      width:min(90%, 690px); padding:13px 24px; text-align:center;
      background:rgba(10, 8, 24, 0.86); backdrop-filter:blur(4px);
    `;
    card.innerHTML = `
      <h2 class="ui-title-font" style="font-size:clamp(16px, 2.0vw, 24px); color:#fef08a; margin-bottom:4px;">
        “El amor nunca se apaga, solo se transforma.”
      </h2>
      <p style="font-size:clamp(13px, 1.25vw, 16px); color:#fde047; font-weight:700; margin-bottom:4px;">
        El Color Que Perdí — Ingeniería en Diseño
      </p>
      <div style="font-size:clamp(13px, 1.25vw, 16px); color:#fff8e7; font-weight:500; line-height:1.4; margin-bottom:10px;">
        <div>Cabrera Daza Brisa Isamar &nbsp;•&nbsp; Chávez Navarrete Dulce Yaireth</div>
      </div>
      <button id="finale-replay-btn" class="ui-title-btn">✦ Volver a Jugar ✦</button>
    `;

    this.screenLayer.appendChild(galleryRow);
    this.screenLayer.appendChild(card);
    document.getElementById('finale-replay-btn')?.addEventListener('click', onReplay);
  }

  public syncHud(): void {
    if (!this.hudLayer || this.hudLayer.style.display === 'none' || !this.hudRefs) return;

    const r = this.hudRefs;
    r.photoSpan.textContent = `📷 ${GameState.photosCollected}/5`;

    r.heartsWrap.style.display = GameState.heartsVisible ? 'inline-flex' : 'none';
    if (GameState.heartsVisible) {
      r.heartSpans.forEach((s, idx) => {
        s.style.color = idx < GameState.lives ? '#c084fc' : '#3b1d5e';
      });
    }

    if (GameState.currentLevel === 2) {
      r.petalSpan.style.display = 'inline';
      r.petalSpan.textContent = `❀ ${GameState.bonusPetals}/3`;
    } else {
      r.petalSpan.style.display = 'none';
    }

    r.skillsWrap.style.display = GameState.chispaAwake ? 'inline-flex' : 'none';
    if (GameState.chispaAwake) {
      r.dashBar.style.width = `${Math.round(GameState.dashReadyRatio * 100)}%`;
      r.dashBar.style.background = GameState.dashReadyRatio >= 1 ? '#60a5fa' : '#2563eb';
      r.pulseBar.style.width = `${Math.round(GameState.pulseReadyRatio * 100)}%`;
      r.pulseBar.style.background = GameState.pulseReadyRatio >= 1 ? '#fde047' : '#d97706';
    }

    r.debugBadge.style.display = GameState.debugHitboxes ? 'inline' : 'none';
    r.muteBtn.textContent = GameState.muted ? '🔇 M' : '🔊 M';
  }

  public showWorldPrompt(scene: Phaser.Scene, worldX: number, worldY: number, label: string): void {
    if (!this.worldPromptEl) return;
    const cam = scene.cameras.main;
    const normX = (worldX - cam.scrollX) / cam.width;
    const normY = (worldY - cam.scrollY) / cam.height;

    if (normX < 0.02 || normX > 0.98 || normY < 0.04 || normY > 0.98) {
      this.worldPromptEl.style.display = 'none';
      return;
    }

    this.worldPromptEl.textContent = label;
    this.worldPromptEl.style.left = `${(normX * 100).toFixed(2)}%`;
    this.worldPromptEl.style.top = `${(normY * 100).toFixed(2)}%`;
    this.worldPromptEl.style.display = 'block';
  }

  public hideWorldPrompt(): void {
    if (this.worldPromptEl) {
      this.worldPromptEl.style.display = 'none';
    }
  }

  public showBanner(message: string): void {
    if (!this.bannerBox) return;
    this.bannerBox.textContent = message;
    this.bannerBox.style.display = 'block';
  }

  public hideBanner(): void {
    if (this.bannerBox) {
      this.bannerBox.style.display = 'none';
    }
  }

  private showAbuelitaWhisper(quote: string): void {
    if (!this.quoteBox) return;
    if (this.quoteInterval) window.clearInterval(this.quoteInterval);
    if (this.quoteTimeout) window.clearTimeout(this.quoteTimeout);

    this.quoteBox.style.display = 'block';
    this.quoteBox.style.opacity = '1';
    this.quoteBox.innerHTML = `
      <div style="font-size:clamp(12px, 1.1vw, 14px); color:#fde047; font-weight:700; letter-spacing:0.04em; margin-bottom:3px;">
        Voz de la Abuelita
      </div>
      <div id="ui-quote-text" style="font-size:clamp(16px, 1.55vw, 19px); line-height:1.5; font-weight:500; color:#fff8e7;"></div>
    `;

    const textEl = document.getElementById('ui-quote-text');
    SoundManager.playCandleLight();

    const full = `“${quote}”`;
    let i = 0;
    this.quoteInterval = window.setInterval(() => {
      i++;
      if (textEl) textEl.textContent = full.slice(0, i);
      if (i % 3 === 0) SoundManager.playVoiceBlip();
      if (i >= full.length && this.quoteInterval) {
        window.clearInterval(this.quoteInterval);
      }
    }, 24);

    this.quoteTimeout = window.setTimeout(() => {
      if (this.quoteBox) {
        this.quoteBox.style.opacity = '0';
        window.setTimeout(() => {
          if (this.quoteBox && this.quoteBox.style.opacity === '0') {
            this.quoteBox.style.display = 'none';
          }
        }, 360);
      }
    }, 6200);
  }

  private showMemoryToast(title: string, text: string): void {
    if (!this.thoughtBox) return;
    if (this.thoughtTimeout) window.clearTimeout(this.thoughtTimeout);

    this.thoughtBox.style.display = 'block';
    this.thoughtBox.innerHTML = `
      <div style="font-size:clamp(13px, 1.2vw, 15px); color:#e9d5ff; font-weight:700; margin-bottom:3px;">
        ✦ ${title}
      </div>
      <div style="font-size:clamp(15px, 1.45vw, 18px); line-height:1.45; color:#fff8e7;">
        ${text}
      </div>
    `;

    this.thoughtTimeout = window.setTimeout(() => {
      if (this.thoughtBox) this.thoughtBox.style.display = 'none';
    }, 4800);
  }

  private renderPauseModal(paused: boolean): void {
    this.syncTouchControlsVisibility();
    if (!this.pauseModal) return;
    if (!paused) {
      this.pauseModal.style.display = 'none';
      return;
    }

    this.pauseModal.style.display = 'flex';
    const modeLabel =
      GameState.mode === 'reto'
        ? 'Modo Reto (Reinicia nivel al perder ♥♥♥)'
        : 'Modo Viaje Sereno (Reaparece en Checkpoints)';
    const touchLabel =
      GameState.touchControlsMode === 'auto'
        ? 'Controles táctiles: Auto'
        : 'Controles táctiles: Desactivados';

    this.pauseModal.innerHTML = `
      <div class="ui-glass-box" style="width:min(88%, 460px); padding:24px 28px; text-align:center;">
        <h2 class="ui-title-font" style="font-size:clamp(20px, 2.5vw, 30px); color:#fde047; margin-bottom:16px;">
          Pausa
        </h2>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button id="pause-resume" class="ui-menu-btn">Continuar Viaje (P)</button>
          <button id="pause-mode" class="ui-menu-btn" style="font-size:clamp(13px, 1.25vw, 16px);">
            [C] ${modeLabel}
          </button>
          <button id="pause-touch" class="ui-menu-btn" style="font-size:clamp(13px, 1.2vw, 15px); color:#cbd5e1;">
            ${touchLabel}
          </button>
          <button id="pause-retry" class="ui-menu-btn">Reiniciar Sendero (R)</button>
          <button id="pause-title" class="ui-menu-btn" style="color:#fb923c;">Menú Principal (T)</button>
        </div>
      </div>
    `;

    document.getElementById('pause-resume')?.addEventListener('click', () => GameState.setPaused(false));
    document.getElementById('pause-mode')?.addEventListener('click', () => {
      SoundManager.playUiMove();
      GameState.toggleDifficultyMode();
      this.renderPauseModal(true);
    });
    document.getElementById('pause-touch')?.addEventListener('click', () => {
      SoundManager.playUiMove();
      GameState.toggleTouchControlsMode();
      this.renderPauseModal(true);
    });
    document.getElementById('pause-retry')?.addEventListener('click', () => {
      GameState.emit('request-restart-level');
    });
    document.getElementById('pause-title')?.addEventListener('click', () => {
      GameState.emit('request-return-title');
    });
  }
}

export const UIOverlay = new DOMOverlayManager();
