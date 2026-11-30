import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (open) {
      <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 md:items-center" role="dialog" aria-modal="true">
        <div class="glass w-full max-w-lg p-6" (click)="$event.stopPropagation()">
          <div class="mb-4 flex items-start justify-between gap-4">
            <h2 class="font-display text-2xl">{{ title }}</h2>
            <button type="button" aria-label="Close dialog" (click)="closed.emit()">
              <i-lucide name="x" class="h-5 w-5"></i-lucide>
            </button>
          </div>
          <ng-content />
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Output() closed = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.open) {
      this.closed.emit();
    }
  }
}
