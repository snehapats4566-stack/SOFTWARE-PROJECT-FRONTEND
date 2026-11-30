import { Component, Input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="flex flex-col items-center justify-center py-16 text-center">
      <div class="mb-4 rounded-full border border-white/10 bg-white/5 p-4">
        <i-lucide [name]="icon" class="h-7 w-7 text-[var(--color-accent)]"></i-lucide>
      </div>
      <h3 class="font-display text-2xl">{{ title }}</h3>
      <p class="mt-2 max-w-md text-sm text-white/50">{{ message }}</p>
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  @Input() title = 'Nothing here yet';
  @Input() message = 'When records appear, they will show up in this list.';
  @Input() icon = 'inbox';
}
