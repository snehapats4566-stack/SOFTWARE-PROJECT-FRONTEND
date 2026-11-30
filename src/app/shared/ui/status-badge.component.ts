import { Component, Input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ComplaintStatus, STATUS_META } from '../../core/models/enums';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <span
      class="chip"
      [style.color]="meta.color"
      [style.background]="'color-mix(in srgb, ' + meta.color + ' 18%, transparent)'"
      [style.border]="'1px solid color-mix(in srgb, ' + meta.color + ' 45%, transparent)'"
    >
      <i-lucide [name]="meta.icon" class="h-3.5 w-3.5"></i-lucide>
      {{ meta.label }}
    </span>
  `,
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: ComplaintStatus;
  get meta() {
    return STATUS_META[this.status];
  }
}
