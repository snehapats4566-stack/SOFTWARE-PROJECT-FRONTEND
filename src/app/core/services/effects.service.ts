import { Injectable, signal } from '@angular/core';

export interface NeonPalette {
  name: string;
  tubes: [string, string, string];
  lights: [string, string, string, string];
}

export const NEON_PALETTES: NeonPalette[] = [
  {
    name: 'Magenta grove',
    tubes: ['#f967fb', '#53bc28', '#6958d5'],
    lights: ['#83f36e', '#fe8a2e', '#ff008a', '#60aed5'],
  },
  {
    name: 'Cyan voltage',
    tubes: ['#60aed5', '#f967fb', '#53bc28'],
    lights: ['#60aed5', '#ff008a', '#83f36e', '#fe8a2e'],
  },
  {
    name: 'Ember violet',
    tubes: ['#fe8a2e', '#6958d5', '#ff008a'],
    lights: ['#fe8a2e', '#6958d5', '#f967fb', '#60aed5'],
  },
  {
    name: 'Forest neon',
    tubes: ['#53bc28', '#83f36e', '#60aed5'],
    lights: ['#83f36e', '#53bc28', '#60aed5', '#f967fb'],
  },
  {
    name: 'Hot signal',
    tubes: ['#ff008a', '#fe8a2e', '#f967fb'],
    lights: ['#ff008a', '#fe8a2e', '#f967fb', '#6958d5'],
  },
  {
    name: 'Deep iris',
    tubes: ['#6958d5', '#60aed5', '#f967fb'],
    lights: ['#6958d5', '#60aed5', '#83f36e', '#ff008a'],
  },
  {
    name: 'Acid dusk',
    tubes: ['#83f36e', '#f967fb', '#fe8a2e'],
    lights: ['#83f36e', '#f967fb', '#fe8a2e', '#6958d5'],
  },
  {
    name: 'Coral night',
    tubes: ['#ff4d6d', '#60aed5', '#6958d5'],
    lights: ['#ff4d6d', '#60aed5', '#fe8a2e', '#f967fb'],
  },
];

const FX_KEY = 'sccms.effects';
const PAL_KEY = 'sccms.palette';

@Injectable({ providedIn: 'root' })
export class EffectsService {
  readonly enabled = signal(localStorage.getItem(FX_KEY) !== 'off');
  readonly paletteIndex = signal(Number(localStorage.getItem(PAL_KEY) ?? 0) || 0);
  readonly palette = signal(NEON_PALETTES[this.paletteIndex() % NEON_PALETTES.length]);

  constructor() {
    this.applyDom();
  }

  toggle(): void {
    this.enabled.update((v) => !v);
    localStorage.setItem(FX_KEY, this.enabled() ? 'on' : 'off');
  }

  cyclePalette(): void {
    const next = (this.paletteIndex() + 1) % NEON_PALETTES.length;
    this.setPalette(next);
  }

  setPalette(index: number): void {
    const i = ((index % NEON_PALETTES.length) + NEON_PALETTES.length) % NEON_PALETTES.length;
    this.paletteIndex.set(i);
    this.palette.set(NEON_PALETTES[i]);
    localStorage.setItem(PAL_KEY, String(i));
    this.applyDom();
  }

  private applyDom(): void {
    document.documentElement.dataset['palette'] = String(this.paletteIndex());
  }
}
