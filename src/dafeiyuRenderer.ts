import idleUrl from './assets/dafeiyu/notail_idle.png';
import blinkUrl from './assets/dafeiyu/notail_blink.png';
import shyUrl from './assets/dafeiyu/notail_shy.png';
import happyUrl from './assets/dafeiyu/notail_happy2.png';
import type { IllustratedBreed } from './catSkins';
import { drawWhiteDragonFace, whiteDragonArt } from './whiteDragonArt';
import {
  drawOrnateDragonArm,
  drawOrnateDragonFace,
  drawOrnateDragonTail,
  ornateDragonArt,
  type IllustratedExpression,
} from './ornateDragonArt';
import { drawRefinedBigFishFace, drawRefinedBubble, drawRefinedWhaleFin, refinedBigFishArt, refinedSleeves } from './refinedBigFishArt';
import { drawDressedArm, type Point } from './spriteLayers';

type SpriteSet = Partial<Record<IllustratedExpression | 'limbs', HTMLImageElement>> & {
  idle: HTMLImageElement;
};

const WAKE_DURATION_MS = 420;
const EYELID_TRANSITION_MS = 130;
const ORNATE_WAKE_DURATION_MS = 1000;
const ORNATE_TIRED_REACTION_MS = 4200;
const ORNATE_TAIL_CONTACT_MS = 170;
const ORNATE_TAIL_RETURN_MS = 266;
const ORNATE_TAIL_END_MS = 548;
const REFINED_KEY_ARM_REACH = 77;

export interface DaFeiYuLayout {
  logicalW: number;
  kbCenterX: number;
  kbCenterY: number;
  kbWidth: number;
  kbHeight: number;
  kbTiltRad: number;
  refinedKeyCenters: readonly Point[];
  keyboardOffsetY: number;
  mouseBtnX: number;
  mouseBtnY: number;
  cursor: { x: number; y: number } | null;
  mouseNX: number;
  mouseLeft: boolean;
  mouseRight: boolean;
  mouseActiveAt: number;
  mouseClickAt: number;
  petEnergy: number;
  privacyMode: boolean;
  privacyTypingAt: number;
  is108: boolean;
}

interface HandState {
  x: number;
  y: number;
  tx: number;
  ty: number;
  lastAt: number;
  squash: number;
  heldVks: Set<number>;
  contactKey?: Point;
}

interface TailStrike {
  keyId: string;
  x: number;
  y: number;
}

type RefinedGesture = {
  kind: 'look' | 'think' | 'wave';
  progress: number;
  amount: number;
};

interface WaterRipple {
  x: number;
  y: number;
  r: number;
  life: number;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: 'heart' | 'drop';
}

interface CelebrationParticle {
  x: number;
  y: number;
  radius: number;
  bornAt: number;
  drift: number;
}

/**
 * Shared keyboard, mouse, gaze, and privacy animation for the illustrated pets.
 * BigFish uses the original sprites under assets/dafeiyu. White Dragon uses its
 * own body, expression overlays, and limb palette.
 */
export class DaFeiYuRenderer {
  private sprites: SpriteSet | null = null;
  private hairBangsCanvas: HTMLCanvasElement | null = null;
  private hairBangsAttempted = false;

  private lastKeyAt = -10000;
  private lastKeyGazeAt = -10000;
  private lastKeyPtX = 214;
  private lastKeyPtY = 353;
  private lastMouseClickAt = -10000;
  private keyTimes: number[] = [];
  private typingHeat = 0;
  private blushLevel = 0;
  private moodTier: 0 | 1 | 2 = 0;
  private moodChangedAt = -10000;
  private nextBlinkAt = performance.now() + 3600 + Math.random() * 2600;
  private blinkUntil = 0;

  // Live2D eye gaze offset in native 224x278 sprite pixel coordinates
  private eyeGazeX = 0;
  private eyeGazeY = 0;

  private bodyShiftX = 0;
  private bodyShiftVel = 0;
  private bodyShiftTarget = 0;
  private bodyTilt = 0;
  private bodyTiltVel = 0;
  private bodyTiltTarget = 0;
  private bodyDiveY = 0;
  private refinedTypingLean = 0;
  private refinedGreetingAt = -10000;
  private refinedGestureActive = false;
  private bodyBob = 0;

  private leftHand: HandState = {
    x: 155,
    y: 312,
    tx: 155,
    ty: 312,
    lastAt: -10000,
    squash: 0,
    heldVks: new Set(),
  };
  private rightHand: HandState = {
    x: 235,
    y: 312,
    tx: 235,
    ty: 312,
    lastAt: -10000,
    squash: 0,
    heldVks: new Set(),
  };

  private tail = {
    relX: 84,
    relY: -36,
    activeWag: 0,
    slapAt: -10000,
    releaseAt: -10000,
    slapTargetX: 340,
    slapTargetY: 355,
    heldVks: new Set<number>(),
    squash: 0,
    phase: 0,
  };

  private ripples: WaterRipple[] = [];
  private particles: FloatingParticle[] = [];
  private celebrationParticles: CelebrationParticle[] = [];
  private celebrating = false;
  private lastCelebrationAt = -10000;
  private restExpression: 'idle' | 'drowsy' | 'tired' | 'asleep' = 'idle';
  private restChangedAt = -10000;
  private dozeAmount = 0;
  private wakeUntil = -10000;
  private glanceTilt = 0;
  private ornateTiredUntil = -10000;
  private ornateTiredSignal = false;

  private readonly whiteDragon: boolean;
  private readonly ornate: boolean;
  private readonly refined: boolean;
  private readonly usesIdleExpressions: boolean;
  private readonly timedTailStrike: boolean;
  private readonly keyArmReach: number | null;
  private lastIdleActivityAt = performance.now();
  private tailImpactAt = -10000;
  private tailContactPressure = 0;
  private tailReturnCurl = 0;
  private ornateTailKeyId: string | null = null;
  private nextOrnateTailStrike: TailStrike | null = null;
  readonly accentColor: string;
  readonly accentSideColor: string;

  constructor(breed: IllustratedBreed = 'dafeiyu') {
    this.whiteDragon = breed === 'white-dragon' || breed === 'white-dragon-ornate';
    this.ornate = breed === 'white-dragon-ornate';
    this.refined = breed === 'dafeiyu-refined';
    this.usesIdleExpressions = this.ornate || this.refined;
    this.timedTailStrike = this.ornate || this.refined;
    this.keyArmReach = this.refined ? REFINED_KEY_ARM_REACH : this.ornate || !this.whiteDragon ? 60 : null;
    if (this.ornate) this.tail.relX = 98;
    this.accentColor = this.whiteDragon ? '#c9a6f5' : '#5cc8ff';
    this.accentSideColor = this.whiteDragon ? '#8056bb' : '#2563eb';
  }

  private ensureSprites() {
    if (!this.sprites) {
      const mk = (src: string) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        return img;
      };
      if (this.usesIdleExpressions) {
        const art = this.ornate ? ornateDragonArt.urls : refinedBigFishArt.urls;
        this.sprites = {
          idle: mk(art.idle), blink: mk(art.blink), shy: mk(art.shy),
          limbs: mk(art.limbs),
          drowsy: mk(art.drowsy), asleep: mk(art.asleep), awake: mk(art.awake),
          closing: mk(art.closing), opening: mk(art.opening),
        };
        if (this.ornate) {
          this.sprites.tired = mk(ornateDragonArt.urls.tired);
          this.sprites.curious = mk(ornateDragonArt.urls.curious);
          this.sprites.focused = mk(ornateDragonArt.urls.focused);
        } else {
          this.sprites.happy = mk(refinedBigFishArt.urls.happy);
        }
      } else {
        this.sprites = this.whiteDragon ? { idle: mk(whiteDragonArt.bodyUrl) } : {
          idle: mk(idleUrl),
          blink: mk(blinkUrl),
          shy: mk(shyUrl),
          happy: mk(happyUrl),
        };
      }
    }
    return this.sprites;
  }

  public releaseSprites(): void {
    if (this.sprites) {
      for (const img of Object.values(this.sprites)) {
        img.src = '';
      }
      this.sprites = null;
    }
    if (this.hairBangsCanvas) {
      this.hairBangsCanvas.width = 0;
      this.hairBangsCanvas.height = 0;
      this.hairBangsCanvas = null;
    }
    this.hairBangsAttempted = false;
  }

  public onPrivacyModeChanged(active: boolean): void {
    if (active) {
      this.leftHand.heldVks.clear();
      this.rightHand.heldVks.clear();
      this.tail.heldVks.clear();
      this.cancelOrnateTailStrike();
      this.ripples.length = 0;
      this.celebrationParticles.length = 0;
      this.ornateTiredUntil = -10000;
      this.refinedGreetingAt = -10000;
      if (this.timedTailStrike) this.tail.slapAt = -10000;
    }
  }

  public cancelOrnateTailStrike(): void {
    if (!this.ornate) return;
    this.ornateTailKeyId = null;
    this.nextOrnateTailStrike = null;
    this.tail.slapAt = -10000;
    this.tail.phase = 0;
    this.tail.heldVks.clear();
    this.tailContactPressure = 0;
    this.tailReturnCurl = 0;
  }

  private startOrnateTailStrike(strike: TailStrike, now: number): void {
    this.ornateTailKeyId = strike.keyId;
    this.tail.slapAt = now;
    this.tail.slapTargetX = strike.x;
    this.tail.slapTargetY = strike.y;
  }

  private requestOrnateTailStrike(strike: TailStrike, now: number): void {
    // Coalesce rapid input into one follow-up, after this curl has finished.
    if (this.ornateTailKeyId !== null) {
      this.nextOrnateTailStrike = strike;
    } else {
      this.startOrnateTailStrike(strike, now);
    }
  }

  public onPrivacyTyping(): void {
    this.bodyBob = Math.min(0.65, this.bodyBob + 0.42);
  }

  public resetLeftHandForMouse(): void {
    this.leftHand.lastAt = -10000;
  }

  public onMouseAction(now: number = performance.now()): void {
    this.lastMouseClickAt = now;
  }

  public onCharacterClick(now: number): void {
    if (this.refined && this.restExpression === 'idle' && now >= this.wakeUntil
      && now - this.refinedGreetingAt >= 2700 && now - this.lastKeyAt >= 650
      && !this.leftHand.heldVks.size && !this.rightHand.heldVks.size && !this.tail.heldVks.size) {
      this.refinedGreetingAt = now;
    }
  }

  public getHandBusyState(now: number): { leftHeld: number; rightHeld: number; rightBusy: boolean } {
    const leftHeld = this.leftHand.heldVks.size;
    const rightHeld = this.rightHand.heldVks.size;
    const rightBusy = rightHeld > 0 || now - this.rightHand.lastAt < 135;
    return { leftHeld, rightHeld, rightBusy };
  }

  public triggerTailPreview(pt: { x: number; y: number }, layout: DaFeiYuLayout, keyId: string): void {
    if (layout.privacyMode) return;
    const now = performance.now();
    this.lastKeyGazeAt = now;
    this.lastKeyPtX = pt.x;
    this.lastKeyPtY = pt.y;
    if (this.ornate) {
      this.requestOrnateTailStrike({ ...pt, keyId }, now);
    } else {
      this.tail.slapAt = now;
      this.tail.releaseAt = now + 220;
      this.tail.slapTargetX = pt.x;
      this.tail.slapTargetY = pt.y;
      this.tail.squash = 1;
    }
    this.bodyBob = Math.min(1.0, this.bodyBob + 0.55);
    const normX = Math.max(-1, Math.min(1, (pt.x - layout.kbCenterX) / (layout.kbWidth * 0.46)));
    this.bodyTiltTarget = normX * 0.065;
    this.bodyShiftTarget = normX * 8;
    if (!this.timedTailStrike) this.showTailImpact(pt.x, pt.y);
  }

  public onKeyDown(
    vk: number,
    pt: { x: number; y: number },
    layout: DaFeiYuLayout,
    repeat: boolean,
    useTail: boolean,
    keyId: string,
  ): void {
    if (layout.privacyMode || repeat) return;
    const now = performance.now();
    this.lastKeyAt = now;
    this.lastKeyGazeAt = now;
    this.lastKeyPtX = pt.x;
    this.lastKeyPtY = pt.y;
    this.keyTimes.push(now);
    this.bodyBob = Math.min(1.1, this.bodyBob + 0.72);

    const charX = layout.is108 ? 268 : 192;
    const normX = Math.max(-1, Math.min(1, (pt.x - layout.kbCenterX) / (layout.kbWidth * 0.46)));
    const mouseBusy = layout.mouseLeft || layout.mouseRight || now - layout.mouseActiveAt < 900;
    const isLeftSide = pt.x < layout.kbCenterX - 2;

    if (useTail) {
      this.tail.heldVks.add(vk);
      if (this.ornate) {
        this.requestOrnateTailStrike({ ...pt, keyId }, now);
      } else {
        this.tail.slapAt = now;
        this.tail.releaseAt = -10000;
        this.tail.slapTargetX = pt.x;
        this.tail.slapTargetY = pt.y;
        this.tail.squash = 1;
      }
      if (!mouseBusy) {
        this.bodyTiltTarget = normX >= 0 ? -0.075 : 0.055;
        this.bodyShiftTarget = normX >= 0 ? -7 : 8;
      }
      if (!this.timedTailStrike) this.showTailImpact(pt.x, pt.y);
    } else if (mouseBusy) {
      // Simultaneous mouse + keyboard: left hand stays glued on mouse, right hand taps main keyboard!
      const shiftBase = layout.is108 ? -88 : -38;
      const curCharX = charX + shiftBase;
      const comfortX = Math.max(curCharX - 10, Math.min(curCharX + 92, pt.x));
      const comfortY = Math.min(layout.kbCenterY + 6, pt.y);
      this.rightHand.tx = this.keyArmReach === null ? comfortX : pt.x;
      this.rightHand.ty = this.keyArmReach === null ? comfortY : pt.y;
      this.rightHand.contactKey = undefined;
      this.rightHand.lastAt = now;
      this.rightHand.squash = 1;
      this.rightHand.heldVks.add(vk);
    } else {
      // Cozy two-handed typing with gentle micro-sway (±5.5°)
      this.bodyTiltTarget = normX * 0.095;
      this.bodyShiftTarget = normX * (layout.is108 ? 22 : 13);
      const comfortX =
        charX +
        this.bodyShiftTarget +
        Math.max(-76, Math.min(76, (pt.x - charX) * 0.78));
      const comfortY = Math.min(layout.kbCenterY + 10, pt.y);
      const hand = isLeftSide ? this.leftHand : this.rightHand;
      hand.tx = this.keyArmReach === null ? comfortX : pt.x;
      hand.ty = this.keyArmReach === null ? comfortY : pt.y;
      hand.contactKey = undefined;
      hand.lastAt = now;
      hand.squash = 1;
      hand.heldVks.add(vk);
    }
  }

  public onKeyUp(vk: number): void {
    const now = performance.now();
    this.leftHand.heldVks.delete(vk);
    this.rightHand.heldVks.delete(vk);
    if (this.tail.heldVks.has(vk)) {
      this.tail.heldVks.delete(vk);
      if (this.tail.heldVks.size === 0) {
        this.tail.releaseAt = now;
      }
    }
  }

  private spawnParticles(x: number, y: number, count: number, onlyDrop: boolean): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * (onlyDrop ? 28 : 48),
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * (onlyDrop ? 2.2 : 0.8),
        vy: -1.1 - Math.random() * 1.2,
        life: 1,
        kind: onlyDrop ? 'drop' : Math.random() > 0.45 ? 'heart' : 'drop',
      });
    }
  }

  private updateIllustratedIdle(dt: number, now: number, layout: DaFeiYuLayout, working: boolean): void {
    const active = working || layout.privacyMode || layout.mouseLeft || layout.mouseRight
      || now - Math.max(layout.mouseActiveAt, layout.mouseClickAt, this.lastMouseClickAt) < 200;
    if (active) {
      if (!layout.privacyMode && (this.restExpression === 'asleep' || this.restExpression === 'tired')) {
        this.wakeUntil = now + this.wakeDuration;
      }
      if (layout.privacyMode) this.wakeUntil = -10000;
      this.lastIdleActivityAt = now;
    }
    const idleFor = now - this.lastIdleActivityAt;
    const drowsyAt = this.ornate ? 15000 : 30000;
    const asleepAt = this.ornate ? 31000 : 33000;
    const nextRest = idleFor >= asleepAt ? 'asleep'
      : this.ornate && idleFor >= 20000 ? 'tired'
        : idleFor >= drowsyAt ? 'drowsy' : 'idle';
    if (nextRest !== this.restExpression) {
      this.restExpression = nextRest;
      this.restChangedAt = now;
    }
    const reactionDoze = this.ornate && !active && now < this.ornateTiredUntil;
    const targetDoze = this.restExpression === 'asleep' ? 1 : this.restExpression === 'tired' || reactionDoze ? 0.60
      : this.restExpression === 'drowsy' ? 0.32 : 0;
    const rate = targetDoze < this.dozeAmount ? 13 : 2.7;
    this.dozeAmount += (targetDoze - this.dozeAmount) * (1 - Math.exp(-rate * dt));
  }

  private get wakeDuration(): number {
    return this.ornate ? ORNATE_WAKE_DURATION_MS : WAKE_DURATION_MS;
  }

  private handIsTyping(hand: HandState, now: number): boolean {
    return now - hand.lastAt < 380 || hand.heldVks.size > 0;
  }

  public get hasActiveRefinedGesture(): boolean {
    return this.refinedGestureActive;
  }

  private getRefinedGesture(now: number, layout: DaFeiYuLayout): RefinedGesture | null {
    if (!this.refined || layout.privacyMode || this.restExpression !== 'idle' || now < this.wakeUntil
      || this.leftHand.heldVks.size || this.rightHand.heldVks.size || this.tail.heldVks.size
      || this.tail.phase > 0.05) return null;

    const greetingAge = now - this.refinedGreetingAt;
    if (greetingAge >= 0 && greetingAge < 1300
      && this.lastKeyAt <= this.refinedGreetingAt && this.lastMouseClickAt <= this.refinedGreetingAt) {
      const progress = greetingAge / 1300;
      return { kind: 'wave', progress, amount: Math.sin(Math.PI * progress) };
    }
    if (layout.mouseLeft || layout.mouseRight || layout.petEnergy > 0.25) return null;
    const idle = now - this.lastIdleActivityAt;
    if (idle >= 6000 && idle < 8900) {
      const progress = (idle - 6000) / 2900;
      return { kind: 'look', progress, amount: Math.sin(Math.PI * progress) };
    }
    if (idle >= 14000 && idle < 16900) {
      const progress = (idle - 14000) / 2900;
      return { kind: 'think', progress, amount: Math.sin(Math.PI * progress) };
    }
    return null;
  }

  public update(dt: number, now: number, layout: DaFeiYuLayout): string | null {
    this.bodyBob *= Math.exp(-12 * dt);

    const isPetted = !layout.privacyMode && layout.petEnergy > 0.25;
    const refinedHandsTyping = this.refined && !layout.privacyMode
      && (this.handIsTyping(this.leftHand, now) || this.handIsTyping(this.rightHand, now));
    const isHappy = !this.ornate && isPetted && !refinedHandsTyping;
    const isTyping =
      !layout.privacyMode &&
      (now - this.lastKeyAt < 550 ||
        this.tail.heldVks.size > 0 ||
        this.leftHand.heldVks.size > 0 ||
        this.rightHand.heldVks.size > 0);
    const mouseMode =
      !layout.privacyMode &&
      !isHappy &&
      this.getRefinedGesture(now, layout)?.kind !== 'wave' &&
      (layout.mouseLeft || layout.mouseRight || now - layout.mouseActiveAt < 900);
    if (this.refined) {
      const lean = !layout.privacyMode && (this.handIsTyping(this.rightHand, now)
        || (!mouseMode && this.handIsTyping(this.leftHand, now))) ? 18 : 0;
      this.refinedTypingLean += (lean - this.refinedTypingLean) * (1 - Math.exp(-20 * dt));
    }
    // 1) Calm 2.8s typing-speed window + hysteresis-locked blush mood (min 2.2s dwell, zero flicker!)
    while (this.keyTimes.length && now - this.keyTimes[0] > 2800) {
      this.keyTimes.shift();
    }
    const typingCPS = this.keyTimes.length / 2.8;
    const heatTarget = layout.privacyMode
      ? 0
      : Math.min(1, Math.max(0, (typingCPS - 2.4) / 5.4));
    if (heatTarget > this.typingHeat) {
      this.typingHeat += (heatTarget - this.typingHeat) * (1 - Math.exp(-2.2 * dt));
    } else {
      this.typingHeat += (heatTarget - this.typingHeat) * (1 - Math.exp(-0.65 * dt));
    }

    const dwell = now - this.moodChangedAt;
    if (this.moodTier === 0) {
      if (this.typingHeat >= 0.40 && dwell >= 1400) {
        this.moodTier = 1;
        this.moodChangedAt = now;
      }
    } else if (this.moodTier === 1) {
      if (this.typingHeat >= 0.78 && dwell >= 1800) {
        this.moodTier = 2;
        this.moodChangedAt = now;
      } else if (this.typingHeat < 0.22 && dwell >= 2200) {
        this.moodTier = 0;
        this.moodChangedAt = now;
      }
    } else if (this.moodTier === 2) {
      if (this.typingHeat < 0.55 && dwell >= 2200) {
        this.moodTier = 1;
        this.moodChangedAt = now;
      }
    }

    if (this.ornate) {
      const tiredSignal = isPetted || this.moodTier === 2;
      if (!layout.privacyMode && tiredSignal && !this.ornateTiredSignal) {
        this.ornateTiredUntil = now + ORNATE_TIRED_REACTION_MS;
      }
      this.ornateTiredSignal = tiredSignal;
    }
    if (this.usesIdleExpressions) this.updateIllustratedIdle(dt, now, layout, isTyping || isPetted);

    const targetBlush = Math.max(
      this.typingHeat * 0.92,
      isHappy ? 0.45 : 0,
      layout.privacyMode ? 0.46 : 0,
      this.moodTier === 1 ? 0.55 : this.moodTier === 2 ? 0.85 : 0,
    );
    this.blushLevel += (targetBlush - this.blushLevel) * (1 - Math.exp(-3.2 * dt));

    // Natural calm blinking every 4.5 - 7.2s
    if (now >= this.nextBlinkAt) {
      this.blinkUntil = now + 135;
      this.nextBlinkAt = now + 4500 + Math.random() * 2700;
    }

    const charX = layout.is108 ? 268 : 192;
    if (!this.usesIdleExpressions && isHappy && Math.random() < 0.06) {
      this.spawnParticles(charX + this.bodyShiftX, 120, 1, false);
    } else if (!this.usesIdleExpressions && !layout.privacyMode && this.moodTier === 2 && Math.random() < 0.025) {
      this.spawnParticles(charX + this.bodyShiftX, 124, 1, false);
    }

    // 2) Body spring physics
    if (layout.privacyMode) {
      this.bodyShiftTarget = 0;
      const shySway =
        Math.sin(now * 0.0042) * 0.032 +
        (now - layout.privacyTypingAt < 240 ? Math.sin(now * 0.04) * 0.024 : 0);
      this.bodyTiltTarget = this.ornate ? shySway * 0.5 - 0.025 : shySway;
      this.bodyDiveY += ((this.ornate ? 11 : 0) - this.bodyDiveY) * (1 - Math.exp(-9 * dt));
    } else if (mouseMode) {
      const baseShift = this.ornate ? (layout.is108 ? -93 : -28) : layout.is108 ? -125 : -38;
      this.bodyShiftTarget = baseShift + (layout.mouseNX - 0.5) * 12;
      this.bodyTiltTarget = this.ornate ? -0.06 : -0.10;
      this.bodyDiveY += ((this.ornate ? 4 : 8) - this.bodyDiveY) * (1 - Math.exp(-10 * dt));
    } else if (!isTyping) {
      this.bodyShiftTarget = 0;
      this.bodyTiltTarget = 0;
      this.bodyDiveY *= Math.exp(-9 * dt);
    } else {
      this.bodyDiveY *= Math.exp(-9 * dt);
    }

    const shiftAcc = (this.bodyShiftTarget - this.bodyShiftX) * 160 - this.bodyShiftVel * 18;
    this.bodyShiftVel += shiftAcc * dt;
    this.bodyShiftX += this.bodyShiftVel * dt;

    const tiltAcc = (this.bodyTiltTarget - this.bodyTilt) * 180 - this.bodyTiltVel * 17;
    this.bodyTiltVel += tiltAcc * dt;
    this.bodyTilt += this.bodyTiltVel * dt;

    // 2a) Follow the pointer between glances at keys and tail slap targets.
    const lastClickTs = Math.max(this.lastMouseClickAt, layout.mouseClickAt || -10000);
    const activeMouseClick =
      !layout.privacyMode &&
      !isHappy &&
      (layout.mouseLeft || layout.mouseRight || now - lastClickTs < 950);
    const activeKeyGaze =
      !layout.privacyMode &&
      !isHappy &&
      (now - this.lastKeyGazeAt < 950 ||
        this.leftHand.heldVks.size > 0 ||
        this.rightHand.heldVks.size > 0 ||
        this.tail.heldVks.size > 0);

    let gazeTarget = !layout.privacyMode && !isHappy ? layout.cursor : null;
    if (activeKeyGaze && (!activeMouseClick || this.lastKeyGazeAt > lastClickTs)) {
      gazeTarget = { x: this.lastKeyPtX, y: this.lastKeyPtY };
    } else if (!gazeTarget && (activeMouseClick || mouseMode)) {
      gazeTarget = { x: layout.mouseBtnX, y: layout.mouseBtnY };
    }

    let gazeTx = 0;
    let gazeTy = 0;
    if (gazeTarget) {
      const g = this.computeGeom(now, layout);
      const eyeWorld = this.refined
        ? { x: (g.eyeLeft.x + g.eyeRight.x) * 0.5, y: (g.eyeLeft.y + g.eyeRight.y) * 0.5 }
        : g.spritePointToWorld(0.49, this.ornate ? 0.444 : this.whiteDragon ? 0.407 : 0.495);
      const wdx = gazeTarget.x - eyeWorld.x;
      const wdy = gazeTarget.y - eyeWorld.y;
      const c = Math.cos(-g.tilt);
      const s = Math.sin(-g.tilt);
      const localDx = wdx * c - wdy * s;
      const localDy = wdx * s + wdy * c;
      gazeTx = Math.max(-4.6, Math.min(4.6, localDx / 21));
      gazeTy = Math.max(-4.3, Math.min(4.3, localDy / 29));
    }
    const gesture = this.getRefinedGesture(now, layout);
    this.refinedGestureActive = gesture !== null;
    if (gesture?.kind === 'look') {
      gazeTx = Math.sin(gesture.progress * Math.PI * 2) * gesture.amount * 4.9;
      gazeTy = gesture.amount * -1.1;
    }

    const gazeRate = gazeTarget ? 24 : 8.5;
    const gazeLerp = 1 - Math.exp(-gazeRate * dt);
    this.eyeGazeX += (gazeTx - this.eyeGazeX) * gazeLerp;
    this.eyeGazeY += (gazeTy - this.eyeGazeY) * gazeLerp;
    if (this.usesIdleExpressions) {
      // Eyes lead the glance. The pose follows more slowly and settles after the pointer stops.
      const glancing = !layout.privacyMode && !isTyping && !layout.mouseLeft && !layout.mouseRight
        && !!layout.cursor && now - layout.mouseActiveAt < 600;
      const lookTarget = gesture?.kind === 'look' ? gazeTx * 0.019
        : gesture?.kind === 'think' ? -0.045 * gesture.amount
          : gesture?.kind === 'wave' ? 0.035 * gesture.amount
          : glancing ? gazeTx * (this.ornate ? 0.009 : 0.008) : 0;
      this.glanceTilt += (lookTarget - this.glanceTilt) * (1 - Math.exp(-6.5 * dt));
    }

    // Keep each tail anchored to the waist as the body moves.
    const gTail = this.computeGeom(now, layout);
    if (this.refined) {
      const celebrating = !layout.privacyMode && (isHappy || this.moodTier === 2);
      if (celebrating && !this.celebrating && now - this.lastCelebrationAt >= 3000) {
        const origin = gTail.spritePointToWorld(0.58, 0.36);
        const radii = [7, 9, 5];
        this.celebrationParticles = radii.map((radius, index) => ({
          x: origin.x + 38 + index * 13, y: origin.y + index * 7,
          radius, bornAt: now + index * 120, drift: 6 + index * 3,
        }));
        this.lastCelebrationAt = now;
      }
      this.celebrating = celebrating;
      while (this.celebrationParticles.length && now - this.celebrationParticles[0].bornAt >= 1250) {
        this.celebrationParticles.shift();
      }
    }
    const tailRoot = gTail.tailRoot;
    const wagSpeed = isHappy
      ? 0.015
      : this.typingHeat > 0.45
        ? 0.014
        : isTyping
          ? 0.0082
          : 0.0042;
    const idleWag = Math.sin(now * wagSpeed) * (isHappy ? 0.34 : 0.16 + this.typingHeat * 0.16);
    const idleReach = this.whiteDragon ? 132 : this.refined ? 94 : 86;
    const maxIdleOffX = Math.max(54, Math.min(idleReach, layout.logicalW - (this.refined ? 31 : 26) - tailRoot.x));
    const idleOffX = (this.ornate ? Math.min(layout.privacyMode ? 67 : 107, layout.logicalW - tailRoot.x - 38) : maxIdleOffX)
      + Math.sin(now * wagSpeed) * 9;
    const idleOffY = (this.ornate ? -57 : this.whiteDragon ? -53 : -36)
      + Math.cos(now * wagSpeed * 1.15) * 7;

    if (this.ornateTailKeyId !== null && now - this.tail.slapAt >= ORNATE_TAIL_END_MS) {
      const next = this.nextOrnateTailStrike;
      this.ornateTailKeyId = null;
      this.nextOrnateTailStrike = null;
      if (next) this.startOrnateTailStrike(next, now);
    }
    const tailAge = Math.max(0, now - this.tail.slapAt);
    const holdingSlap =
      !layout.privacyMode &&
      (this.tail.heldVks.size > 0 || (this.tail.slapAt > 0 && tailAge < 260));
    let targetPhase = 0;
    let ornateTailLanded: string | null = null;
    this.tailContactPressure = 0;
    this.tailReturnCurl = 0;
    if (this.timedTailStrike) {
      const contactAt = this.refined ? 178 : ORNATE_TAIL_CONTACT_MS;
      const returnAt = this.refined ? 390 : ORNATE_TAIL_RETURN_MS;
      const returnDuration = this.refined ? 310 : ORNATE_TAIL_END_MS - ORNATE_TAIL_RETURN_MS;
      if (!layout.privacyMode && this.tail.slapAt > 0) {
        const sweep = Math.min(1, tailAge / contactAt);
        const returnStart = this.refined
          ? Math.max(returnAt, this.tail.releaseAt - this.tail.slapAt)
          : returnAt;
        const retract = this.refined && this.tail.heldVks.size > 0
          ? 0
          : Math.min(1, Math.max(0, (tailAge - returnStart) / returnDuration));
        targetPhase = sweep * sweep * (3 - 2 * sweep) * (1 - retract * retract * (3 - 2 * retract));
        if (tailAge >= contactAt && tailAge < returnAt + 75 && this.tailImpactAt !== this.tail.slapAt) {
          this.tailImpactAt = this.tail.slapAt;
          if (this.refined) this.showTailImpact(this.tail.slapTargetX, this.tail.slapTargetY);
          ornateTailLanded = this.ornateTailKeyId;
        }
        if (this.ornate && this.tailImpactAt === this.tail.slapAt) {
          const elapsed = tailAge - contactAt;
          this.tailContactPressure = Math.max(0, Math.min(elapsed / 32, (105 - elapsed) / 73, 1));
          this.tailReturnCurl = Math.sin(retract * Math.PI);
        }
      }
      this.tail.phase = targetPhase;
    } else if (holdingSlap) {
      targetPhase = Math.min(1, tailAge / 65);
    } else if (!layout.privacyMode && this.tail.slapAt > 0) {
      const holdEnd = Math.max(this.tail.slapAt + 260, this.tail.releaseAt);
      const retElapsed = Math.max(0, now - holdEnd);
      targetPhase = Math.max(0, 1 - retElapsed / 220);
    }
    if (!this.timedTailStrike) {
      this.tail.phase += (targetPhase - this.tail.phase) * (1 - Math.exp(-34 * dt));
      if (this.tail.phase < 0.002 && targetPhase === 0) this.tail.phase = 0;
    }

    const slapOffX = this.tail.slapTargetX - tailRoot.x;
    const slapOffY = this.tail.slapTargetY - tailRoot.y;
    const targetRelX = idleOffX + (slapOffX - idleOffX) * this.tail.phase;
    const lift = this.timedTailStrike ? Math.sin(this.tail.phase * Math.PI) * (this.refined ? 31 : 17) : 0;
    const targetRelY = idleOffY + (slapOffY - idleOffY) * this.tail.phase - lift - this.tailReturnCurl * 7;
    const tLerp = 1 - Math.exp((this.timedTailStrike ? -75 : -36) * dt);
    this.tail.relX += (targetRelX - this.tail.relX) * tLerp;
    this.tail.relY += (targetRelY - this.tail.relY) * tLerp;
    this.tail.squash *= Math.exp(-11 * dt);
    this.tail.activeWag = idleWag * (1 - this.tail.phase) + -0.08 * this.tail.phase;

    // 3) Ripples & particles
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += 58 * dt;
      rp.life -= 2.2 * dt;
      if (rp.life <= 0) this.ripples.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.022 * (dt * 60);
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    return ornateTailLanded;
  }

  private showTailImpact(x: number, y: number): void {
    this.ripples.push({ x, y, r: 6, life: 1 });
    this.ripples.push({ x, y, r: 2, life: 0.85 });
    this.spawnParticles(x, y - 8, 3, true);
  }

  private computeGeom(now: number, layout: DaFeiYuLayout) {
    const charX = layout.is108 ? 268 : 192;
    const baseCharY = layout.is108 ? 366 : 364;
    const breath = Math.sin(now * 0.0034) * 2.2 + this.bodyBob * 3.8 + this.bodyDiveY;
    const charCenterX = charX + this.bodyShiftX;
    const wakeProgress = Math.max(0, Math.min(1, (this.wakeUntil - now) / this.wakeDuration));
    const wakeLift = wakeProgress > 0 ? Math.sin(Math.PI * wakeProgress) * (this.ornate ? 7 : 9) : 0;
    const charBaseY = baseCharY + breath + this.dozeAmount * (this.ornate ? 12 : 15) - wakeLift
      + (this.ornate ? 114 : this.whiteDragon ? 68 : this.refined ? 33 + this.refinedTypingLean : 0);
    const drawW = this.ornate ? 286 : this.whiteDragon ? 290 : this.refined ? 310 : layout.is108 ? 268 : 262;
    const art = this.ornate ? ornateDragonArt : this.whiteDragon ? whiteDragonArt : this.refined ? refinedBigFishArt : null;
    const drawH = drawW * (art ? art.height / art.width : 278 / 224);
    const pivotOff = 48;
    const pivotY = charBaseY - pivotOff;
    const tilt = this.bodyTilt + this.glanceTilt + this.dozeAmount * (this.ornate ? 0.10 : 0.075);
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);

    const scaleX = art ? 1 + this.bodyBob * 0.022 : 1;
    const scaleY = art ? 1 - this.bodyBob * 0.018 : 1;
    const spritePointToWorld = (normX: number, normY: number) => {
      const lx = (normX - 0.5) * drawW * scaleX;
      const ly = (normY * drawH - drawH + pivotOff) * scaleY;
      return {
        x: charCenterX + lx * c - ly * s,
        y: pivotY + lx * s + ly * c,
      };
    };
    const artAnchor = ([x, y]: readonly [number, number]) => spritePointToWorld(x, y);

    return {
      charCenterX,
      charBaseY,
      drawW,
      drawH,
      pivotOff,
      pivotY,
      tilt,
      spritePointToWorld,
      tailRoot: art
        ? artAnchor(art.tailRoot)
        : spritePointToWorld(0.56, 0.785),
      shoulderLeft: art
        ? artAnchor(art.shoulders[0])
        : spritePointToWorld(0.39, 0.653),
      shoulderRight: art
        ? artAnchor(art.shoulders[1])
        : spritePointToWorld(0.61, 0.653),
      eyeLeft: art
        ? artAnchor(art.eyes[0])
        : spritePointToWorld(0.390, 0.476),
      eyeRight: art
        ? artAnchor(art.eyes[1])
        : spritePointToWorld(0.598, 0.476),
    };
  }

  private ensureHairBangsCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
    if (this.hairBangsAttempted) return this.hairBangsCanvas;
    if (!img.complete || img.naturalWidth <= 0) return null;
    this.hairBangsAttempted = true;
    try {
      const cropX = 60;
      const cropY = 105;
      const cropW = 102;
      const cropH = 42;
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = 224;
      srcCanvas.height = 278;
      const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
      if (!sctx) return null;
      sctx.drawImage(img, 0, 0, 224, 278);
      const idata = sctx.getImageData(cropX, cropY, cropW, cropH);
      const d = idata.data;
      for (let ly = 0; ly < cropH; ly++) {
        const y = cropY + ly;
        for (let lx = 0; lx < cropW; lx++) {
          const x = cropX + lx;
          const idx = (ly * cropW + lx) * 4;
          const r = d[idx];
          const g = d[idx + 1];
          const b = d[idx + 2];
          const a = d[idx + 3];
          const inCenterBangs =
            (x >= 96 && x <= 122 && y <= 137) || (x >= 100 && x <= 118 && y <= 141);
          const inOuterHair = (x <= 69 || x >= 149) && y <= 145;
          const isHairPixel =
            a > 90 && ((r < 175 && b >= r - 6) || (r < 125 && g < 120 && b < 165));
          if (!((inCenterBangs || inOuterHair) && isHairPixel)) {
            d[idx + 3] = 0;
          }
        }
      }
      const out = document.createElement('canvas');
      out.width = cropW;
      out.height = cropH;
      const octx = out.getContext('2d');
      if (!octx) return null;
      octx.putImageData(idata, 0, 0);
      this.hairBangsCanvas = out;
      return out;
    } catch {
      return null;
    }
  }

  private traceClosedSpline(
    ctx: CanvasRenderingContext2D,
    pts: ReadonlyArray<readonly [number, number]>,
  ): void {
    const n = pts.length;
    if (n < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2[0], p2[1]);
    }
    ctx.closePath();
  }

  /**
   * Draws Live2D-style moving sapphire eyes in native 224x278 sprite space when looking toward mouse/keyboard.
   * Smoothly crossfades to 100% original untouched sprite pixels when looking straight ahead at rest.
   */
  private renderLiveEyes(
    ctx: CanvasRenderingContext2D,
    gazeX: number,
    gazeY: number,
    idleImg: HTMLImageElement,
  ): void {
    const gazeMag = Math.hypot(gazeX, gazeY);
    const alpha = Math.min(1, gazeMag / 0.55);
    if (alpha <= 0.02) return;

    const eyes: Array<{
      side: -1 | 1;
      ix: number;
      iy: number;
      irx: number;
      iry: number;
      pts: ReadonlyArray<readonly [number, number]>;
    }> = [
      {
        side: -1,
        ix: 84.5,
        iy: 137.4,
        irx: 9.7,
        iry: 10.2,
        pts: [
          [69.8, 132.8],
          [76.0, 128.0],
          [85.0, 127.4],
          [93.5, 129.4],
          [97.2, 134.5],
          [95.5, 143.5],
          [89.0, 147.2],
          [80.0, 147.2],
          [72.5, 143.8],
          [69.8, 138.0],
        ],
      },
      {
        side: 1,
        ix: 133.5,
        iy: 137.2,
        irx: 9.8,
        iry: 10.2,
        pts: [
          [120.8, 134.5],
          [124.5, 129.2],
          [133.5, 127.2],
          [142.5, 128.0],
          [148.2, 132.8],
          [148.2, 138.0],
          [145.5, 143.8],
          [138.0, 147.2],
          [129.0, 147.2],
          [122.5, 143.5],
        ],
      },
    ];

    ctx.save();
    ctx.globalAlpha = alpha;

    for (const e of eyes) {
      ctx.save();
      this.traceClosedSpline(ctx, e.pts);
      ctx.clip();

      // 1) Warm anime sclera + cool-lavender upper-lash cast shadow
      const scleraGrad = ctx.createLinearGradient(0, 127, 0, 146);
      scleraGrad.addColorStop(0.0, '#c0b4c8');
      scleraGrad.addColorStop(0.28, '#e8dce2');
      scleraGrad.addColorStop(0.58, '#f6ecf0');
      scleraGrad.addColorStop(1.0, '#faf3f5');
      ctx.fillStyle = scleraGrad;
      ctx.fillRect(e.ix - 18, 125, 36, 25);

      // 2) Moving ocean-sapphire iris (matched 1:1 to notail_idle.png)
      const icx = e.ix + gazeX;
      const icy = e.iy + gazeY;
      const irx = e.irx;
      const iry = e.iry;

      ctx.fillStyle = '#1a2446';
      ctx.beginPath();
      ctx.ellipse(icx, icy, irx, iry, 0, 0, Math.PI * 2);
      ctx.fill();

      const irisGrad = ctx.createLinearGradient(icx, icy - iry * 0.92, icx, icy + iry * 0.92);
      irisGrad.addColorStop(0.0, '#162654');
      irisGrad.addColorStop(0.36, '#28407c');
      irisGrad.addColorStop(0.66, '#5898ca');
      irisGrad.addColorStop(0.88, '#b6e4f6');
      irisGrad.addColorStop(1.0, '#90b8cc');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(icx, icy, irx * 0.91, iry * 0.91, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(164, 226, 248, 0.62)';
      ctx.beginPath();
      ctx.ellipse(icx, icy + iry * 0.44, irx * 0.62, iry * 0.30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep central pupil with subtle gaze parallax
      const pcx = icx + gazeX * 0.22;
      const pcy = icy + gazeY * 0.22 - 0.4;
      const prx = irx * 0.42;
      const pry = iry * 0.46;
      ctx.fillStyle = 'rgba(10, 30, 74, 0.92)';
      ctx.beginPath();
      ctx.ellipse(pcx, pcy, prx, pry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(4, 18, 52, 0.96)';
      ctx.beginPath();
      ctx.ellipse(pcx, pcy, prx * 0.52, pry * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft upper-lash shadow across top of iris
      ctx.fillStyle = 'rgba(18, 28, 64, 0.40)';
      ctx.beginPath();
      ctx.ellipse(icx, icy - iry * 0.72, irx * 0.95, iry * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glossy starlight catchlights
      const hlX = icx + (e.side === -1 ? 0.6 : -0.3);
      const hlY = icy - iry * 0.50;
      ctx.fillStyle = 'rgba(244, 250, 255, 0.97)';
      ctx.beginPath();
      ctx.arc(hlX, hlY, 2.1, 0, Math.PI * 2);
      ctx.fill();

      const hl2X = icx + (e.side === -1 ? -3.4 : 3.4);
      const hl2Y = icy + iry * 0.30;
      ctx.fillStyle = 'rgba(235, 250, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(hl2X, hl2Y, 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Re-composite exact center bangs & outer side hair ON TOP of eye sockets!
    const bangs = this.ensureHairBangsCanvas(idleImg);
    if (bangs) {
      ctx.drawImage(bangs, 60, 105);
    }

    ctx.restore();
  }

  private drawPetTail(
    ctx: CanvasRenderingContext2D,
    layout: DaFeiYuLayout,
    root: { x: number; y: number },
    layer: 'back' | 'front',
  ): void {
    const tip = { x: root.x + this.tail.relX, y: root.y + this.tail.relY };
    const atlas = this.sprites?.limbs;
    const keyboardTop = layout.kbCenterY - layout.kbHeight * 0.43;
    if (this.ornate) {
      drawOrnateDragonTail(
        ctx, atlas, root, tip, this.tail.phase, this.tailContactPressure, this.tailReturnCurl,
        keyboardTop, layout.logicalW, layer,
      );
    } else {
      this.drawWhaleTail(
        ctx, root.x, root.y, tip.x, tip.y, this.tail.phase, this.tail.activeWag, layout.logicalW, layer,
      );
    }
  }

  private bodyExpression(now: number, layout: DaFeiYuLayout): IllustratedExpression {
    if (layout.privacyMode) return 'blink';
    if (this.ornate && now < this.ornateTiredUntil) return 'tired';
    if (this.usesIdleExpressions) {
      if (now < this.wakeUntil) {
        return now < this.wakeUntil - this.wakeDuration + EYELID_TRANSITION_MS ? 'opening' : 'awake';
      }
      if (this.restExpression === 'asleep' && now - this.restChangedAt < EYELID_TRANSITION_MS) return 'closing';
      if (this.restExpression !== 'idle') return this.restExpression;
    }
    if (this.ornate) {
      if (now - Math.max(layout.mouseClickAt, this.lastMouseClickAt) < 1750 || this.moodTier > 0) return 'shy';
      if (this.keyTimes.length >= 4 && now - this.lastKeyAt < 650) return 'focused';
      const idleFor = now - this.lastIdleActivityAt;
      if (idleFor >= 6500 && idleFor < 10000) return 'curious';
      return now < this.blinkUntil ? 'blink' : 'idle';
    }
    const gesture = this.getRefinedGesture(now, layout);
    if (gesture?.kind === 'wave') return 'happy';
    if (gesture?.kind === 'think' && gesture.amount > 0.2) return 'shy';
    if (layout.petEnergy > 0.25 || this.moodTier === 2) return 'happy';
    if (this.moodTier === 1) return 'shy';
    return now < this.blinkUntil ? 'blink' : 'idle';
  }

  private keyHandTarget(
    shoulder: Point, hand: HandState, side: 'left' | 'right', layout: DaFeiYuLayout,
  ): Point {
    if (this.keyArmReach === null) return { x: hand.tx, y: hand.ty };
    // Keep the sleeve near its own shoulder, even for the numpad or during a body lean.
    const minX = side === 'left' ? -32 : -18;
    const maxX = side === 'left' ? 18 : 32;
    if (this.refined) return this.refinedKeyHandTarget(shoulder, hand, minX, maxX, layout);
    const dx = Math.max(minX, Math.min(maxX, hand.tx - shoulder.x));
    const dy = Math.max(28, Math.min(52, hand.ty - shoulder.y));
    return { x: shoulder.x + dx, y: shoulder.y + dy };
  }

  private refinedKeyHandTarget(
    shoulder: Point, hand: HandState, minX: number, maxX: number, layout: DaFeiYuLayout,
  ): Point {
    const shiftRemaining = Math.max(-80, Math.min(80, this.bodyShiftTarget - this.bodyShiftX));
    const leanRemaining = Math.max(0, 18 - this.refinedTypingLean);
    const settledX = shoulder.x + shiftRemaining;
    const settledY = shoulder.y + leanRemaining;
    const preferredX = Math.max(settledX + minX, Math.min(settledX + maxX, hand.tx));
    const current = hand.contactKey;
    if (current && layout.refinedKeyCenters.includes(current)
      && Math.hypot(current.x - settledX, current.y + layout.keyboardOffsetY - settledY) <= REFINED_KEY_ARM_REACH) {
      return { x: current.x, y: current.y + layout.keyboardOffsetY };
    }
    let best: Point | undefined;
    let nearest: Point | undefined;
    let bestScore = Infinity;
    let nearestDistance = Infinity;
    for (const key of layout.refinedKeyCenters) {
      const y = key.y + layout.keyboardOffsetY;
      const distance = (key.x - settledX) ** 2 + (y - settledY) ** 2;
      if (distance < nearestDistance) {
        nearest = key;
        nearestDistance = distance;
      }
      if (distance > (REFINED_KEY_ARM_REACH - 4) ** 2) continue;
      const score = (key.x - preferredX) ** 2 * 2 + (key.y - hand.ty) ** 2;
      if (score < bestScore) {
        best = key;
        bestScore = score;
      }
    }
    const key = best ?? nearest;
    hand.contactKey = key;
    return key ? { x: key.x, y: key.y + layout.keyboardOffsetY } : { x: hand.tx, y: hand.ty };
  }

  /** Body and the tail root are painted behind the keyboard and mouse. */
  public renderBody(ctx: CanvasRenderingContext2D, now: number, layout: DaFeiYuLayout): void {
    const g = this.computeGeom(now, layout);
    const sprites = this.ensureSprites();
    this.drawPetTail(ctx, layout, g.tailRoot, 'back');
    const exprKey = this.bodyExpression(now, layout);
    const img = this.ornate || this.refined ? sprites.idle : sprites[exprKey] || sprites.idle;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, layout.logicalW, layout.kbCenterY - layout.kbHeight * 0.36);
      ctx.clip();
      ctx.translate(g.charCenterX, g.pivotY);
      ctx.rotate(g.tilt);
      ctx.scale(1 + this.bodyBob * 0.022, 1 - this.bodyBob * 0.018);
      ctx.drawImage(img, -g.drawW * 0.5, -g.drawH + g.pivotOff, g.drawW, g.drawH);

      // Live2D eye gaze toward mouse/keyboard when eyes are open
      if (this.ornate || this.refined) {
        const art = this.ornate ? ornateDragonArt : refinedBigFishArt;
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / art.width, g.drawH / art.height);
        const drawFace = this.ornate ? drawOrnateDragonFace : drawRefinedBigFishFace;
        drawFace(
          ctx, img, exprKey === 'idle' ? undefined : sprites[exprKey], this.eyeGazeX, this.eyeGazeY,
        );
        ctx.restore();
      } else if (this.whiteDragon) {
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / whiteDragonArt.width, g.drawH / whiteDragonArt.height);
        const face = exprKey === 'blink' || exprKey === 'shy' || exprKey === 'happy' ? exprKey : 'idle';
        drawWhiteDragonFace(ctx, img, face, this.eyeGazeX, this.eyeGazeY);
        ctx.restore();
      } else if (exprKey === 'idle') {
        ctx.save();
        ctx.translate(-g.drawW * 0.5, -g.drawH + g.pivotOff);
        ctx.scale(g.drawW / 224, g.drawH / 278);
        this.renderLiveEyes(ctx, this.eyeGazeX, this.eyeGazeY, sprites.idle);
        ctx.restore();
      }

      // Soft natural watercolor cheek blush strictly BELOW her eyes
      if (this.blushLevel > 0.08 && !this.ornate && !this.refined) {
        const cheekY = this.whiteDragon ? 0.451 : 0.562;
        const cheeks = [
          { x: (0.372 - 0.5) * g.drawW, y: cheekY * g.drawH - g.drawH + g.pivotOff },
          { x: (0.616 - 0.5) * g.drawW, y: cheekY * g.drawH - g.drawH + g.pivotOff },
        ];
        for (const ch of cheeks) {
          const rX = 11.5 + this.blushLevel * 4.5;
          const rY = 6.2 + this.blushLevel * 2.2;
          const grad = ctx.createRadialGradient(ch.x, ch.y, 1, ch.x, ch.y, rX);
          grad.addColorStop(0, `rgba(255, 110, 148, ${(this.blushLevel * 0.46).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(255, 138, 170, ${(this.blushLevel * 0.22).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 140, 170, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(ch.x, ch.y, rX, rY, 0, 0, Math.PI * 2);
          ctx.fill();

          if (this.blushLevel > 0.52) {
            const lineA = Math.min(1, (this.blushLevel - 0.52) / 0.40) * 0.36;
            ctx.strokeStyle = `rgba(235, 88, 132, ${lineA.toFixed(3)})`;
            ctx.lineWidth = 1.05;
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (const ox of [-3.4, 0, 3.4]) {
              ctx.moveTo(ch.x + ox - 0.9, ch.y + 1.8);
              ctx.lineTo(ch.x + ox + 1.0, ch.y - 1.5);
            }
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  /** Layer 2 (drawn AFTER keyboard & mouse): water ripples, animated whale tail, plump round hands, particles. */
  public renderForeground(
    ctx: CanvasRenderingContext2D,
    dt: number,
    now: number,
    layout: DaFeiYuLayout,
  ): void {
    const g = this.computeGeom(now, layout);
    const shL = g.shoulderLeft;
    const shR = g.shoulderRight;
    const tailRoot = g.tailRoot;
    const gesture = this.getRefinedGesture(now, layout);

    const leftPressing = this.handIsTyping(this.leftHand, now);
    const rightPressing = this.handIsTyping(this.rightHand, now);
    const isHappy = !this.ornate && !layout.privacyMode && layout.petEnergy > 0.25
      && !(this.refined && (leftPressing || rightPressing));
    const mouseMode =
      !layout.privacyMode &&
      !isHappy &&
      gesture?.kind !== 'wave' &&
      (layout.mouseLeft || layout.mouseRight || now - layout.mouseActiveAt < 900);

    // 1) Water slap ripples on keyboard
    for (const rp of this.ripples) {
      ctx.save();
      ctx.globalAlpha = rp.life * 0.82;
      ctx.strokeStyle = this.whiteDragon ? '#d4a9ff' : '#67d8ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2) Only draw the arching front half & fluke of the whale tail in foreground while slapping a key,
    // keeping the waist root strictly behind her body & keyboard bezel!
    if (this.tail.phase > 0.12) {
      this.drawPetTail(ctx, layout, tailRoot, 'front');
    }

    // 3) Pure round chibi hands (covering closed eyes in privacyMode!)
    const leftTyping =
      !layout.privacyMode &&
      !mouseMode &&
      leftPressing;
    const rightTyping =
      !layout.privacyMode &&
      rightPressing;

    let lTargetX: number;
    let lTargetY: number;
    let rTargetX: number;
    let rTargetY: number;
    if (layout.privacyMode) {
      const eyeL = g.eyeLeft;
      const eyeR = g.eyeRight;
      const shyBob = Math.sin(now * 0.008) * 1.4;
      lTargetX = eyeL.x + (this.ornate ? 7 : 0);
      lTargetY = eyeL.y - (this.ornate ? 4 : 0) + shyBob;
      rTargetX = eyeR.x - (this.ornate ? 7 : 0);
      rTargetY = eyeR.y - (this.ornate ? 4 : 0) - shyBob;
    } else if (isHappy) {
      const cheer = Math.sin(now * 0.016) * 5.0;
      lTargetX = shL.x - 14;
      lTargetY = shL.y + 4 + cheer;
      rTargetX = shR.x + 14;
      rTargetY = shR.y + 4 - cheer;
    } else {
      if (mouseMode) {
        const pressOff = layout.mouseLeft || layout.mouseRight ? 2.5 : 0;
        lTargetX = layout.mouseBtnX;
        lTargetY = layout.mouseBtnY + pressOff;
      } else if (leftTyping) {
        const target = this.keyHandTarget(shL, this.leftHand, 'left', layout);
        lTargetX = target.x;
        lTargetY = target.y;
      } else {
        lTargetX = shL.x - 15;
        lTargetY = shL.y + (this.refined ? 49 : 34);
      }
      if (rightTyping) {
        const target = this.keyHandTarget(shR, this.rightHand, 'right', layout);
        rTargetX = target.x;
        rTargetY = target.y;
      } else {
        rTargetX = shR.x + 15;
        rTargetY = shR.y + (this.refined ? 49 : 34);
      }
    }
    if (gesture) {
      const palm = gesture.kind === 'look'
        ? { x: g.eyeRight.x + 22, y: g.eyeRight.y - 7 }
        : gesture.kind === 'think'
          ? g.spritePointToWorld(0.53, 0.50)
          : {
              x: shR.x + 54 + 13 * Math.sin(gesture.progress * Math.PI * 5),
              y: shR.y - 37 - 11 * Math.cos(gesture.progress * Math.PI * 5),
            };
      rTargetX += (palm.x - rTargetX) * gesture.amount;
      rTargetY += (palm.y - rTargetY) * gesture.amount;
    }

    const hLerp = 1 - Math.exp(-26 * dt);
    this.leftHand.x += (lTargetX - this.leftHand.x) * hLerp;
    this.leftHand.y += (lTargetY - this.leftHand.y) * hLerp;
    this.rightHand.x += (rTargetX - this.rightHand.x) * hLerp;
    this.rightHand.y += (rTargetY - this.rightHand.y) * hLerp;
    this.leftHand.squash *= Math.exp(-14 * dt);
    this.rightHand.squash *= Math.exp(-14 * dt);

    const maxMouseReach = this.whiteDragon ? 118 : layout.is108 ? 96 : 88;
    const maxKeyReach = this.whiteDragon ? 101 : 72;
    const leftKeyReach = !isHappy && leftTyping ? this.keyArmReach : null;
    const rightKeyReach = !isHappy && rightTyping ? this.keyArmReach : null;
    const atlas = this.sprites?.limbs;
    if (this.refined && atlas?.complete && atlas.naturalWidth > 0) {
      drawDressedArm(ctx, atlas, refinedSleeves.left, shL, this.leftHand, mouseMode ? 130 : leftKeyReach ?? 108, this.leftHand.squash, 0.21);
      drawDressedArm(ctx, atlas, refinedSleeves.right, shR, this.rightHand, rightKeyReach ?? 108, this.rightHand.squash, 0.21);
    } else if (this.ornate && atlas?.complete && atlas.naturalWidth > 0) {
      const leftReach = mouseMode ? 132 : leftKeyReach ?? maxKeyReach;
      const rightReach = rightKeyReach ?? maxKeyReach;
      drawOrnateDragonArm(ctx, atlas, shL, this.leftHand, 'left', leftReach, this.leftHand.squash);
      drawOrnateDragonArm(ctx, atlas, shR, this.rightHand, 'right', rightReach, this.rightHand.squash);
    } else {
      this.drawChubbyArm(
        ctx,
        shL.x,
        shL.y,
        this.leftHand.x,
        this.leftHand.y,
        'left',
        this.leftHand.squash,
        mouseMode ? maxMouseReach : leftKeyReach ?? maxKeyReach,
      );
      this.drawChubbyArm(
        ctx,
        shR.x,
        shR.y,
        this.rightHand.x,
        this.rightHand.y,
        'right',
        this.rightHand.squash,
        rightKeyReach ?? (mouseMode ? Math.max(86, maxKeyReach) : maxKeyReach),
      );
    }

    // 4) Water droplets & hearts
    if (gesture?.kind === 'think') {
      const origin = g.spritePointToWorld(0.76, 0.31);
      for (let index = 0; index < 3; index++) {
        const age = (gesture.progress - 0.12 - index * 0.105) / 0.48;
        if (age <= 0 || age >= 1) continue;
        drawRefinedBubble(ctx, origin.x + 8 * index + age * 13, origin.y - 6 * index - age * 29,
          5.5 + 2 * index, Math.sin(Math.PI * age) * 0.8);
      }
    }
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.font = '14px sans-serif';
      ctx.fillText(this.whiteDragon ? (p.kind === 'heart' ? '💜' : '✦') : (p.kind === 'heart' ? '💙' : '💧'), p.x, p.y);
      ctx.restore();
    }
    if (!layout.privacyMode) {
      for (const particle of this.celebrationParticles) {
        const age = (now - particle.bornAt) / 1250;
        if (age < 0 || age >= 1) continue;
        const opacity = Math.min(1, age * 8, (1 - age) * 3) * 0.86;
        drawRefinedBubble(ctx, particle.x + Math.sin(age * 5) * particle.drift, particle.y - age * 55,
          particle.radius * (0.76 + age * 0.29), opacity);
      }
    }
  }

  private drawWhaleTail(
    ctx: CanvasRenderingContext2D,
    rootX: number,
    rootY: number,
    tipX: number,
    tipY: number,
    slapPhase: number,
    wagAngle: number,
    logicalW: number,
    layer: 'back' | 'front',
  ): void {
    const idleCtrlX = rootX + 52;
    const idleCtrlY = rootY - 6;
    // Smoothly wrap around the right hip and sweep over the keyboard deck when slapping far-left keys
    // so the whale tail never cuts across her torso or face!
    const crossLeft = Math.max(0, Math.min(1, (rootX + 24 - tipX) / 145));
    const nearSlapCtrlX = Math.min(logicalW - 18, Math.max(rootX + 94, tipX + 42));
    const nearSlapCtrlY = Math.min(rootY - 42, (rootY + tipY) * 0.5 - 64);
    const farSlapCtrlX = Math.min(logicalW - 16, rootX + 104);
    const farSlapCtrlY = Math.max(rootY + 28, tipY - 14);
    const slapCtrlX = nearSlapCtrlX + (farSlapCtrlX - nearSlapCtrlX) * crossLeft;
    const slapCtrlY = nearSlapCtrlY + (farSlapCtrlY - nearSlapCtrlY) * crossLeft;

    const ctrlX = idleCtrlX + (slapCtrlX - idleCtrlX) * slapPhase;
    const ctrlY = idleCtrlY + (slapCtrlY - idleCtrlY) * slapPhase;

    const steps = 14;
    const pts: Array<{ x: number; y: number; nx: number; ny: number; r: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * (this.refined ? 0.94 : 0.90);
      const omt = 1 - t;
      const x = omt * omt * rootX + 2 * omt * t * ctrlX + t * t * tipX;
      const y = omt * omt * rootY + 2 * omt * t * ctrlY + t * t * tipY;
      const tx = 2 * omt * (ctrlX - rootX) + 2 * t * (tipX - ctrlX);
      const ty = 2 * omt * (ctrlY - rootY) + 2 * t * (tipY - ctrlY);
      const len = Math.max(0.001, Math.hypot(tx, ty));
      const nx = -ty / len;
      const ny = tx / len;
      const baseRadius = t < 0.14 ? 7.2 + (t / 0.14) * 2.8 : 10.0 * (1 - ((t - 0.14) / 0.86) * 0.56);
      const r = baseRadius + (this.refined ? 2.6 + 0.8 * t : 0);
      pts.push({ x, y, nx, ny, r });
    }

    const startIdx = layer === 'front' ? Math.floor(steps * 0.42) : 0;
    const drawFluke = layer === 'front' ? true : slapPhase <= 0.12;
    const tipAng = Math.atan2(tipY - ctrlY, tipX - ctrlX) + wagAngle;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (layer === 'front' && slapPhase > 0.25) {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 40, 88, 0.22)';
      ctx.beginPath();
      ctx.ellipse(tipX, tipY + 6, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const stemGrad = ctx.createLinearGradient(rootX, rootY, tipX, tipY);
    stemGrad.addColorStop(0, this.whiteDragon ? '#74608f' : this.refined ? '#253159' : 'rgba(24, 34, 68, 0.92)');
    stemGrad.addColorStop(0.18, this.whiteDragon ? '#a98ac5' : this.refined ? '#344477' : '#1d3269');
    stemGrad.addColorStop(0.55, this.whiteDragon ? '#d2b9e3' : this.refined ? '#4669a1' : '#2957a4');
    stemGrad.addColorStop(1, this.whiteDragon ? '#eee0f4' : this.refined ? '#5577a8' : '#52b2eb');

    ctx.beginPath();
    ctx.moveTo(
      pts[startIdx].x + pts[startIdx].nx * pts[startIdx].r,
      pts[startIdx].y + pts[startIdx].ny * pts[startIdx].r,
    );
    for (let i = startIdx + 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x + pts[i].nx * pts[i].r, pts[i].y + pts[i].ny * pts[i].r);
    }
    for (let i = pts.length - 1; i >= startIdx; i--) {
      ctx.lineTo(pts[i].x - pts[i].nx * pts[i].r, pts[i].y - pts[i].ny * pts[i].r);
    }
    ctx.closePath();
    ctx.fillStyle = stemGrad;
    ctx.fill();

    const edgeStart = Math.max(1, startIdx);
    ctx.strokeStyle = this.whiteDragon ? '#6b527b' : '#16203d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = edgeStart; i < pts.length; i++) {
      const px = pts[i].x + pts[i].nx * pts[i].r;
      const py = pts[i].y + pts[i].ny * pts[i].r;
      if (i === edgeStart) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = edgeStart; i < pts.length; i++) {
      const px = pts[i].x - pts[i].nx * pts[i].r;
      const py = pts[i].y - pts[i].ny * pts[i].r;
      if (i === edgeStart) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const hlStart = Math.max(2, startIdx);
    ctx.strokeStyle = this.whiteDragon ? 'rgba(253, 234, 255, 0.76)'
      : this.refined ? 'rgba(175, 205, 242, 0.36)' : 'rgba(170, 232, 255, 0.48)';
    ctx.lineWidth = this.refined ? 2.1 : 3.0;
    ctx.beginPath();
    for (let i = hlStart; i < pts.length; i++) {
      const hx = pts[i].x + pts[i].nx * (pts[i].r * 0.35);
      const hy = pts[i].y + pts[i].ny * (pts[i].r * 0.35);
      if (i === hlStart) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.stroke();

    if (!drawFluke) {
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(tipAng);
    const sq = this.tail.squash;
    const scaleMult = 1.05 + slapPhase * 0.10;
    ctx.scale(scaleMult * (1 + sq * 0.16), scaleMult * (1 - sq * 0.10));

    if (this.refined) {
      // A small idle cant presents the longer upper lobe, then eases into the original contact angle.
      ctx.rotate(0.23 * (1 - slapPhase));
      drawRefinedWhaleFin(ctx);
      ctx.restore();
      ctx.restore();
      return;
    }

    if (this.whiteDragon) {
      const fin = ctx.createLinearGradient(-15, 0, 15, -8);
      fin.addColorStop(0, '#e8d6f2');
      fin.addColorStop(0.68, '#c0a3d7');
      fin.addColorStop(1, '#9978b7');
      ctx.fillStyle = fin;
      ctx.strokeStyle = '#6b527b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.bezierCurveTo(-4, -4, -3, -14, 3, -14);
      ctx.quadraticCurveTo(9, -12, 17, -17);
      ctx.bezierCurveTo(15, -5, 9, 5, 0, 7);
      ctx.quadraticCurveTo(-7, 5, -14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      return;
    }

    const flukeGrad = ctx.createRadialGradient(-6, 0, 2, 4, 0, 28);
    flukeGrad.addColorStop(0, '#96ecff');
    flukeGrad.addColorStop(0.38, '#4ba8e6');
    flukeGrad.addColorStop(0.78, '#26539e');
    flukeGrad.addColorStop(1, '#182f68');

    ctx.fillStyle = flukeGrad;
    ctx.strokeStyle = '#151f3b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.bezierCurveTo(-8, -19, 8, -30, 19, -23);
    ctx.bezierCurveTo(22, -14, 14, -4, 3, 0);
    ctx.bezierCurveTo(14, 4, 22, 14, 19, 23);
    ctx.bezierCurveTo(8, 30, -8, 19, -13, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(215, 248, 255, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.quadraticCurveTo(2, -11, 13, -17);
    ctx.moveTo(-8, 2);
    ctx.quadraticCurveTo(2, 11, 13, 17);
    ctx.moveTo(-6, -1);
    ctx.quadraticCurveTo(1, -6, 8, -9);
    ctx.moveTo(-6, 1);
    ctx.quadraticCurveTo(1, 6, 8, 9);
    ctx.stroke();

    ctx.fillStyle = 'rgba(230, 252, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-4, -7, 4.2, 2.2, -0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  private drawChubbyArm(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    targetX: number,
    targetY: number,
    side: 'left' | 'right',
    squash: number,
    maxLen: number,
  ): void {
    const dx = targetX - sx;
    const dy = targetY - sy;
    const rawLen = Math.max(1, Math.hypot(dx, dy));
    const len = Math.min(rawLen, maxLen);
    const ux = dx / rawLen;
    const uy = dy / rawLen;
    const px = sx + ux * len;
    const py = sy + uy * len;
    const nx = -uy;
    const ny = ux;
    const ang = Math.atan2(dy, dx);
    const sgn = side === 'left' ? -1 : 1;

    const wristDist = Math.max(14, len - 9);
    const wx = sx + ux * wristDist;
    const wy = sy + uy * wristDist;
    const rSh = 9.2;
    const rCuff = 12.0;
    const midX = (sx + wx) * 0.5 + nx * (sgn * 2.5);
    const midY = (sy + wy) * 0.5 + ny * (sgn * 2.5);

    ctx.save();
    const grad = ctx.createLinearGradient(sx, sy, wx, wy);
    grad.addColorStop(0, this.whiteDragon ? '#f5eaf6' : '#1f223b');
    grad.addColorStop(0.65, this.whiteDragon ? '#e5d4ed' : '#272b4b');
    grad.addColorStop(1, this.whiteDragon ? '#cbb3df' : '#31365e');

    ctx.beginPath();
    ctx.moveTo(sx + nx * rSh, sy + ny * rSh);
    ctx.quadraticCurveTo(midX + nx * 11.0, midY + ny * 11.0, wx + nx * rCuff, wy + ny * rCuff);
    ctx.lineTo(wx - nx * rCuff, wy - ny * rCuff);
    ctx.quadraticCurveTo(midX - nx * 11.0, midY - ny * 11.0, sx - nx * rSh, sy - ny * rSh);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sx, sy, rSh, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.whiteDragon ? '#80668e' : '#181a2e';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + nx * rSh, sy + ny * rSh);
    ctx.quadraticCurveTo(midX + nx * 11.0, midY + ny * 11.0, wx + nx * rCuff, wy + ny * rCuff);
    ctx.moveTo(sx - nx * rSh, sy - ny * rSh);
    ctx.quadraticCurveTo(midX - nx * 11.0, midY - ny * 11.0, wx - nx * rCuff, wy - ny * rCuff);
    ctx.stroke();

    const trimDist = Math.max(8, wristDist - 5.5);
    ctx.save();
    ctx.translate(sx + ux * trimDist, sy + uy * trimDist);
    ctx.rotate(ang + Math.PI / 2);
    ctx.strokeStyle = 'rgba(205, 212, 232, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-rCuff + 2, 0);
    ctx.lineTo(rCuff - 2, 0);
    ctx.stroke();
    ctx.fillStyle = this.whiteDragon ? '#976bbb' : '#e7c67b';
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = '#f8f9fe';
    ctx.strokeStyle = this.whiteDragon ? '#927aa5' : '#252844';
    ctx.lineWidth = 1.8;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 4.4, 0, 4.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 10.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pure round chibi hand (zero thumb!)
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = '#fde7df';
    ctx.strokeStyle = '#3d2c35';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.4 * (1 + squash * 0.14), 8.2 * (1 - squash * 0.10), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.arc(-2.2, -2.2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }
}
