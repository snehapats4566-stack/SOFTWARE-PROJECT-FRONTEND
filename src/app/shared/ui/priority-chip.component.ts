import { Component, Input } from '@angular/core';
import { Priority, PRIORITY_META } from '../../core/models/enums';

@Component({
  selector: 'app-priority-chip',
  standalone: true,
  template: `
    <span
      class="chip"
      [class.animate-[pulse-urgent_1.6s_ease-in-out_infinite]]="priority === 'URGENT'"
      [style.color]="meta.color"
      [style.background]="'color-mix(in srgb, ' + meta.color + ' 18%, transparent)'"
      [style.border]="'1px solid color-mix(in srgb, ' + meta.color + ' 50%, transparent)'"
    >
      <span class="h-1.5 w-1.5 rounded-full" [style.background]="meta.color"></span>
      {{ meta.label }}
    </span>
  `,
})
export class PriorityChipComponent {
  @Input({ required: true }) priority!: Priority;
  get meta() {
    return PRIORITY_META[this.priority];
  }
}
