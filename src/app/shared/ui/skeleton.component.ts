import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `
    <div class="space-y-3">
      @for (row of rows; track $index) {
        <div class="shimmer h-12 rounded-xl"></div>
      }
    </div>
  `,
})
export class SkeletonComponent {
  @Input() count = 4;
  get rows(): number[] {
    return Array.from({ length: this.count });
  }
}
