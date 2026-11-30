import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="flex min-h-screen items-center justify-center p-4">
      <div class="text-center">
        <p class="font-display text-[8rem] font-bold leading-none text-[var(--color-accent)] opacity-30">404</p>
        <h1 class="font-display text-3xl font-bold">Page not found</h1>
        <p class="mt-2 text-white/50">The page you're looking for doesn't exist or has been moved.</p>
        <a routerLink="/" class="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-6 py-3 text-sm font-semibold text-black transition hover:brightness-110">
          <i-lucide name="arrow-right" class="h-4 w-4 rotate-180"></i-lucide>
          Back to Home
        </a>
      </div>
    </div>
  `,
})
export class NotFoundComponent {}
