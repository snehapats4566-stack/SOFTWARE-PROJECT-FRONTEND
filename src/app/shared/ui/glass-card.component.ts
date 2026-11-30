import { Component, Input } from '@angular/core';
import { GlowFollowDirective } from '../directives/glow-follow.directive';
import { TiltDirective } from '../directives/tilt.directive';

@Component({
  selector: 'app-glass-card',
  standalone: true,
  imports: [TiltDirective, GlowFollowDirective],
  template: `
    <div
      class="glass glow-card relative overflow-hidden p-5 transition-transform duration-300"
      [class.p-0]="flush"
      appGlowFollow
      [appTilt]="tilt"
    >
      <ng-content />
    </div>
  `,
  styles: `
    .glow-card::before {
      content: '';
      pointer-events: none;
      position: absolute;
      inset: 0;
      background: radial-gradient(420px circle at var(--gx, 50%) var(--gy, 0%), color-mix(in srgb, var(--color-accent) 22%, transparent), transparent 55%);
      opacity: 0;
      transition: opacity 0.3s ease;
    }
    .glow-card:hover::before {
      opacity: 1;
    }
  `,
})
export class GlassCardComponent {
  @Input() tilt = true;
  @Input() flush = false;
}
