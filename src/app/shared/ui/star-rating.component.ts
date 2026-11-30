import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="flex items-center gap-1" role="radiogroup" [attr.aria-label]="'Rating ' + value + ' of 5'">
      @for (star of stars; track star) {
        <button
          type="button"
          class="p-0.5"
          [attr.aria-checked]="star <= value"
          role="radio"
          [disabled]="readonly"
          (click)="select(star)"
        >
          <i-lucide
            name="star"
            class="h-6 w-6"
            [class.text-amber-400]="star <= value"
            [class.fill-amber-400]="star <= value"
            [class.text-white]="star > value"
            [class.opacity-25]="star > value"
          ></i-lucide>
        </button>
      }
    </div>
  `,
})
export class StarRatingComponent {
  @Input() value = 0;
  @Input() readonly = false;
  @Output() valueChange = new EventEmitter<number>();
  stars = [1, 2, 3, 4, 5];

  select(star: number): void {
    if (this.readonly) {
      return;
    }
    this.value = star;
    this.valueChange.emit(star);
  }
}
