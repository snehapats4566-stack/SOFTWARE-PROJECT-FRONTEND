import { Component } from '@angular/core';
import { RouterOutlet, ActivatedRoute } from '@angular/router';
import { NavbarComponent } from './navbar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <app-navbar />
    <div class="app-scrim pointer-events-none fixed inset-0 z-[1]" [style.--scrim]="scrimLevel"></div>
    <main class="pointer-events-none relative z-[2] min-h-screen pt-16">
      <div class="pointer-events-auto mx-auto max-w-7xl px-4 py-6 md:px-8">
        <router-outlet />
      </div>
    </main>
  `,
})
export class MainLayoutComponent {
  scrimLevel = 0.6;
}
