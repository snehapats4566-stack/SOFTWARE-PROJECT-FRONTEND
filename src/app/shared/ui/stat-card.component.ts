import { Component, Input, OnChanges, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { RevealDirective } from '../directives/reveal.directive';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [LucideAngularModule, RevealDirective],
  template: `
    <div class="glass p-5" appReveal>
      <div class="flex items-start justify-between">
        <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">{{ label }}</p>
        <i-lucide [name]="icon" class="h-4 w-4 text-[var(--color-accent)]"></i-lucide>
      </div>
      <p class="mt-3 font-display text-4xl font-bold">{{ display() }}</p>
      @if (hint) {
        <p class="mt-1 text-xs text-white/45">{{ hint }}</p>
      }
    </div>
  `,
})
export class StatCardComponent implements OnChanges {
  @Input({ required: true }) label = '';
  @Input() value = 0;
  @Input() icon = 'bar-chart-3';
  @Input() hint = '';
  display = signal(0);

  ngOnChanges(): void {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      this.display.set(this.value);
      return;
    }
    const target = this.value;
    const start = this.display();
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 600);
      this.display.set(Math.round(start + (target - start) * p));
      if (p < 1) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  }
}
