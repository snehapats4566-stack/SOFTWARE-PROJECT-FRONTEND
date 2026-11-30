import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';
import { EffectsService, NEON_PALETTES } from '../core/services/effects.service';

type TubesApp = {
  tubes: { setColors: (c: string[]) => void; setLightsColors: (c: string[]) => void };
  three?: { maxPixelRatio?: number; minPixelRatio?: number; resize?: () => void };
  dispose?: () => void;
};

@Component({
  selector: 'app-tubes-background',
  standalone: true,
  template: `
    <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <canvas #canvas class="h-full w-full" [class.hidden]="fallback()"></canvas>
      <div class="mesh-fallback absolute inset-0" [class.hidden]="!fallback()"></div>
    </div>
  `,
  styles: `
    .mesh-fallback {
      background:
        radial-gradient(circle at 20% 20%, color-mix(in srgb, var(--color-magenta) 35%, transparent), transparent 40%),
        radial-gradient(circle at 80% 30%, color-mix(in srgb, var(--color-violet) 32%, transparent), transparent 42%),
        radial-gradient(circle at 40% 80%, color-mix(in srgb, var(--color-cyan) 28%, transparent), transparent 45%),
        radial-gradient(circle at 70% 70%, color-mix(in srgb, var(--color-green) 22%, transparent), transparent 40%),
        #05060a;
      animation: mesh 18s ease-in-out infinite alternate;
    }
    @keyframes mesh {
      from { filter: hue-rotate(0deg) saturate(1); }
      to { filter: hue-rotate(25deg) saturate(1.15); }
    }
  `,
})
export class TubesBackgroundComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  private readonly zone = inject(NgZone);
  readonly effects = inject(EffectsService);
  private app: TubesApp | null = null;
  private inited = false;
  private clickHandler?: (e: MouseEvent) => void;
  private visHandler?: () => void;
  fallbackFlag = false;

  fallback(): boolean {
    return this.fallbackFlag || !this.effects.enabled();
  }

  ngAfterViewInit(): void {
    if (this.inited) {
      return;
    }
    this.inited = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768 || 'ontouchstart' in window;
    if (reduce || small || !this.webglOk()) {
      this.fallbackFlag = true;
      return;
    }
    this.zone.runOutsideAngular(() => {
      void this.boot();
    });
  }

  ngOnDestroy(): void {
    this.teardown();
  }

  private async boot(): Promise<void> {
    const canvas = this.canvasRef.nativeElement;
    const palette = this.effects.palette();
    try {
      const mod = await this.loadTubes();
      const TubesCursor = mod.default;
      this.app = TubesCursor(canvas, {
        tubes: { colors: [...palette.tubes], lights: { intensity: 200, colors: [...palette.lights] } },
      });
      if (this.app.three) {
        this.app.three.maxPixelRatio = 1.5;
        this.app.three.minPixelRatio = 1;
        this.app.three.resize?.();
      }
      this.clickHandler = (event: MouseEvent) => this.onClick(event);
      window.addEventListener('click', this.clickHandler);
      this.visHandler = () => this.onVisibility();
      document.addEventListener('visibilitychange', this.visHandler);
      this.effects.paletteIndex();
    } catch {
      this.fallbackFlag = true;
    }
  }

  private async loadTubes(): Promise<{ default: (canvas: HTMLCanvasElement, opts?: any) => TubesApp }> {
    try {
      return await import('threejs-components/build/cursors/tubes1.min.js') as { default: (canvas: HTMLCanvasElement, opts?: any) => TubesApp };
    } catch {
      const url = 'https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js';
      const dyn = new Function('u', 'return import(u)') as (u: string) => Promise<{ default: (c: HTMLCanvasElement, o?: any) => TubesApp }>;
      return dyn(url);
    }
  }

  private onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }
    if (target.closest('a,button,input,textarea,select,[data-no-randomize]')) {
      return;
    }
    this.effects.cyclePalette();
    const p = NEON_PALETTES[this.effects.paletteIndex()];
    this.app?.tubes.setColors([...p.tubes]);
    this.app?.tubes.setLightsColors([...p.lights]);
  }

  private onVisibility(): void {
    if (!this.app?.three) {
      return;
    }
    if (document.hidden) {
      this.app.three.resize?.();
    }
  }

  private webglOk(): boolean {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch {
      return false;
    }
  }

  private teardown(): void {
    if (this.clickHandler) {
      window.removeEventListener('click', this.clickHandler);
    }
    if (this.visHandler) {
      document.removeEventListener('visibilitychange', this.visHandler);
    }
    this.app?.dispose?.();
    this.app = null;
  }
}
