import { Component, Input } from '@angular/core';
import { MagneticDirective } from '../directives/magnetic.directive';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [MagneticDirective, LucideAngularModule],
  template: `
    <button
      [type]="type"
      [disabled]="disabled || loading"
      appMagnetic
      class="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold uppercase tracking-wider transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
      [class]="toneClass"
    >
      @if (loading) {
        <i-lucide name="loader" class="h-4 w-4 animate-spin"></i-lucide>
      }
      <ng-content />
    </button>
  `,
})
export class UiButtonComponent {
  @Input() type: 'button' | 'submit' = 'button';
  @Input() variant: 'primary' | 'ghost' | 'danger' | 'outline' = 'primary';
  @Input() disabled = false;
  @Input() loading = false;

  get toneClass(): string {
    switch (this.variant) {
      case 'ghost':
        return 'bg-white/5 text-white hover:bg-white/10';
      case 'danger':
        return 'bg-rose-500/90 text-white shadow-glow hover:bg-rose-400';
      case 'outline':
        return 'border border-white/15 bg-transparent text-white hover:border-white/40';
      default:
        return 'bg-[var(--color-accent)] text-black shadow-glow hover:brightness-110';
    }
  }
}
