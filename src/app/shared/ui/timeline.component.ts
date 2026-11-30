import { DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { HistoryItem } from '../../core/models/complaint.model';
import { STATUS_META } from '../../core/models/enums';
import { RelativeTimePipe } from '../pipes/relative-time.pipe';
import { StatusBadgeComponent } from './status-badge.component';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [DatePipe, RelativeTimePipe, StatusBadgeComponent],
  template: `
    <ol class="space-y-4">
      @for (item of items; track item.id) {
        <li class="relative flex gap-4 border-l border-white/10 pl-6">
          <span
            class="absolute -left-1.5 top-1 h-3 w-3 rounded-full"
            [style.background]="STATUS_META[item.newStatus].color"
          ></span>
          <div>
            <app-status-badge [status]="item.newStatus" />
            <p class="mt-1 text-sm text-white/70">{{ item.notes || 'Status updated' }}</p>
            <p class="text-xs text-white/40" [title]="item.changedAt | date: 'medium'">
              {{ item.changedByName }} · {{ item.changedAt | relativeTime }}
            </p>
          </div>
        </li>
      }
    </ol>
  `,
})
export class TimelineComponent {
  @Input() items: HistoryItem[] = [];
  readonly STATUS_META = STATUS_META;
}
