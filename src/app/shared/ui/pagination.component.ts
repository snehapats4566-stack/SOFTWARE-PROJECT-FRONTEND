import { Component, EventEmitter, Input, Output } from '@angular/core';
import { UiButtonComponent } from './ui-button.component';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [UiButtonComponent],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-white/60">
      <p>{{ total }} records · page {{ page + 1 }} of {{ totalPages || 1 }}</p>
      <div class="flex gap-2">
        <app-button variant="ghost" [disabled]="page <= 0" (click)="change(page - 1)">Prev</app-button>
        <app-button variant="ghost" [disabled]="page + 1 >= totalPages" (click)="change(page + 1)">Next</app-button>
      </div>
    </div>
  `,
})
export class PaginationComponent {
  @Input() page = 0;
  @Input() totalPages = 0;
  @Input() total = 0;
  @Output() pageChange = new EventEmitter<number>();

  change(next: number): void {
    this.pageChange.emit(next);
  }
}
