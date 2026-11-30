import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { GlassCardComponent } from '../../shared/ui/glass-card.component';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, RevealDirective, GlassCardComponent],
  template: `
    <div class="pointer-events-none relative z-[2] min-h-screen">
      <!-- Hero -->
      <section class="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div class="pointer-events-auto">
          <p class="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-accent)]">Smart Campus Platform</p>
          <h1 class="font-display text-4xl font-bold uppercase leading-tight tracking-tight md:text-6xl lg:text-7xl">
            <span class="block">Smart Campus</span>
            <span class="block text-[var(--color-accent)]">Complaint</span>
            <span class="block">Management</span>
          </h1>
          <p class="mx-auto mt-6 max-w-xl text-base text-white/50 md:text-lg">
            Report campus issues, follow their progress, and share feedback after resolution.
          </p>
          <div class="mt-8 flex flex-wrap justify-center gap-4">
            @if (auth.isAuthenticated()) {
              <a [routerLink]="auth.homeFor()" class="rounded-xl bg-[var(--color-accent)] px-8 py-3 text-sm font-semibold uppercase tracking-wider text-black transition hover:brightness-110">
                Go to Dashboard
              </a>
            } @else {
              <a routerLink="/register" class="rounded-xl bg-[var(--color-accent)] px-8 py-3 text-sm font-semibold uppercase tracking-wider text-black transition hover:brightness-110">
                Get Started
              </a>
              <a routerLink="/login" class="rounded-xl border border-white/15 px-8 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:border-white/40">
                Sign In
              </a>
            }
          </div>
          <p class="mt-12 animate-pulse text-xs text-white/30">Move your cursor around · Click to change colors</p>
        </div>
      </section>

      <!-- How it works -->
      <section class="pointer-events-auto mx-auto max-w-6xl px-4 py-24">
        <div class="app-scrim rounded-3xl px-6 py-16 md:px-16" style="--scrim: 0.5">
          <h2 class="mb-12 text-center font-display text-3xl font-bold uppercase tracking-tight md:text-4xl" appReveal>
            How It <span class="text-[var(--color-accent)]">Works</span>
          </h2>
          <div class="grid gap-8 md:grid-cols-3">
            @for (step of steps; track step.title; let i = $index) {
              <div appReveal class="text-center" [style.transition-delay]="(i * 120) + 'ms'">
                <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                  <i-lucide [name]="step.icon" class="h-7 w-7 text-[var(--color-accent)]"></i-lucide>
                </div>
                <div class="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--color-accent)]">Step {{ i + 1 }}</div>
                <h3 class="font-display text-xl font-bold">{{ step.title }}</h3>
                <p class="mt-2 text-sm text-white/50">{{ step.desc }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Features -->
      <section class="pointer-events-auto mx-auto max-w-6xl px-4 py-24">
        <h2 class="mb-12 text-center font-display text-3xl font-bold uppercase tracking-tight md:text-4xl" appReveal>
          Powerful <span class="text-[var(--color-accent)]">Features</span>
        </h2>
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (feature of features; track feature.title; let i = $index) {
            <app-glass-card>
              <div appReveal [style.transition-delay]="(i * 80) + 'ms'">
                <i-lucide [name]="feature.icon" class="mb-3 h-6 w-6 text-[var(--color-accent)]"></i-lucide>
                <h3 class="font-display text-lg font-bold">{{ feature.title }}</h3>
                <p class="mt-2 text-sm text-white/50">{{ feature.desc }}</p>
              </div>
            </app-glass-card>
          }
        </div>
      </section>

      <!-- Footer -->
      <footer class="pointer-events-auto border-t border-white/5 px-4 py-8 text-center text-xs text-white/30">
        <p>Tubes cursor effect by <strong>Kevin Levron</strong> (threejs-components)</p>
        <p class="mt-2">&copy; {{ year }} Smart Campus Complaint Management System</p>
      </footer>
    </div>
  `,
})
export class LandingComponent {
  readonly auth = inject(AuthService);
  readonly year = new Date().getFullYear();

  readonly steps = [
    { icon: 'clipboard-list', title: 'Submit', desc: 'File a complaint with details, category, location and priority.' },
    { icon: 'timer', title: 'Track', desc: 'Follow your complaint through every status change in real time.' },
    { icon: 'circle-check', title: 'Follow up', desc: 'Track status updates and share feedback when your issue is resolved.' },
  ];

  readonly features = [
    { icon: 'timer', title: 'Real-time Tracking', desc: 'Watch your complaint progress through each stage with live status updates.' },
    { icon: 'alert-triangle', title: 'Clear Priorities', desc: 'Set the urgency of each issue so campus support can understand its impact.' },
    { icon: 'layout-dashboard', title: 'Personal Dashboard', desc: 'See your open issues, recent updates, and complaint trends.' },
    { icon: 'star', title: 'Feedback System', desc: 'Rate and review resolution quality to drive continuous improvement.' },
  ];
}
