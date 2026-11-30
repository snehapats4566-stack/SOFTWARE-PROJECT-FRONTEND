import { Component, inject, signal, HostListener, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../core/services/auth.service';
import { EffectsService } from '../core/services/effects.service';
import { ComplaintService } from '../core/services/complaint.service';
import { ComplaintSummary } from '../core/models/complaint.model';
import { RelativeTimePipe } from '../shared/pipes/relative-time.pipe';
import { StatusBadgeComponent } from '../shared/ui/status-badge.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule, RelativeTimePipe, StatusBadgeComponent],
  template: `
    <nav
      class="fixed left-0 right-0 top-0 z-40 transition-transform duration-300"
      [class.-translate-y-full]="hidden()"
    >
      <div class="glass border-b border-white/5 px-4 py-3 md:px-8">
        <div class="mx-auto flex max-w-7xl items-center justify-between">
          <!-- Logo -->
          <a routerLink="/" class="font-display text-xl font-bold tracking-tight">
            <span class="text-[var(--color-accent)]">SCC</span><span class="text-white">MS</span>
          </a>

          <!-- Desktop Nav -->
          <div class="hidden items-center gap-1 md:flex">
            @if (auth.isAuthenticated()) {
              <a routerLink="/reporter/dashboard" routerLinkActive="!text-[var(--color-accent)]"
                 class="rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white/60 transition hover:text-white">Dashboard</a>
              <a routerLink="/reporter/submit" routerLinkActive="!text-[var(--color-accent)]"
                 class="rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white/60 transition hover:text-white">Submit</a>
              <a routerLink="/reporter/complaints" routerLinkActive="!text-[var(--color-accent)]"
                 class="rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white/60 transition hover:text-white">My Complaints</a>
            }
          </div>

          <!-- Right side -->
          <div class="flex items-center gap-2">
            <!-- Effects toggle -->
            <button
              type="button"
              data-no-randomize
              class="rounded-lg p-2 text-white/50 transition hover:bg-white/5 hover:text-white"
              [title]="effects.enabled() ? 'Turn effects off' : 'Turn effects on'"
              (click)="effects.toggle()"
            >
              <i-lucide [name]="effects.enabled() ? 'sparkles' : 'eye-off'" class="h-4 w-4"></i-lucide>
            </button>

            <!-- Palette -->
            <button
              type="button"
              data-no-randomize
              class="rounded-lg p-2 text-white/50 transition hover:bg-white/5 hover:text-white"
              title="Change palette"
              (click)="effects.cyclePalette()"
            >
              <i-lucide name="palette" class="h-4 w-4"></i-lucide>
            </button>

            @if (auth.isAuthenticated()) {
              <!-- Notifications -->
              <div class="relative" data-no-randomize>
                <button
                  type="button"
                  class="relative rounded-lg p-2 text-white/60 transition hover:bg-white/5 hover:text-white"
                  title="Recent updates"
                  (click)="toggleNotif()"
                >
                  <i-lucide name="bell" class="h-4 w-4"></i-lucide>
                  @if (recentUpdates().length) {
                    <span class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--color-accent)] shadow-[0_0_8px_var(--color-accent)]"></span>
                  }
                </button>
                @if (notifOpen()) {
                  <div class="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-white/10 bg-[#0d0e14]/95 p-2 shadow-2xl backdrop-blur-xl">
                    <div class="flex items-center justify-between border-b border-white/10 px-3 py-2">
                      <span class="text-xs font-semibold uppercase tracking-wider text-white/70">Recent Activity</span>
                      <a routerLink="/reporter/complaints" (click)="notifOpen.set(false)" class="text-[11px] text-[var(--color-accent)] hover:underline">View all</a>
                    </div>
                    <div class="mt-1 max-h-72 space-y-1 overflow-y-auto">
                      @for (item of recentUpdates(); track item.id) {
                        <a
                          [routerLink]="['/reporter/complaints', item.id]"
                          (click)="notifOpen.set(false)"
                          class="block rounded-xl px-3 py-2.5 transition hover:bg-white/5"
                        >
                          <div class="flex items-center justify-between gap-2">
                            <span class="text-[10px] font-semibold text-white/40">{{ item.referenceNo }}</span>
                            <span class="text-[10px] text-white/40">{{ item.updatedAt | relativeTime }}</span>
                          </div>
                          <p class="mt-0.5 truncate text-xs font-medium text-white">{{ item.title }}</p>
                          <div class="mt-1.5"><app-status-badge [status]="item.status" /></div>
                        </a>
                      } @empty {
                        <p class="px-3 py-6 text-center text-xs text-white/40">No recent updates</p>
                      }
                    </div>
                  </div>
                }
              </div>

              <!-- Profile menu -->
              <div class="relative" data-no-randomize>
                <button
                  type="button"
                  class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-white/5 hover:text-white"
                  (click)="profileOpen.set(!profileOpen()); notifOpen.set(false)"
                >
                  <i-lucide name="user" class="h-4 w-4"></i-lucide>
                  <span class="hidden md:inline">{{ auth.user()?.name }}</span>
                  <i-lucide name="chevron-down" class="h-3 w-3"></i-lucide>
                </button>
                @if (profileOpen()) {
                  <div class="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-white/10 bg-[#0d0e14]/95 p-1 shadow-xl backdrop-blur-xl">
                    <div class="border-b border-white/10 px-3 py-2">
                      <p class="text-xs font-semibold text-white">{{ auth.user()?.name }}</p>
                      <p class="text-[10px] text-white/40">{{ auth.user()?.email }}</p>
                    </div>
                    <a
                      routerLink="/reporter/profile"
                      (click)="profileOpen.set(false)"
                      class="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-white/5 hover:text-white"
                    >
                      <i-lucide name="settings" class="h-4 w-4"></i-lucide>
                      Profile & Security
                    </a>
                    <button
                      type="button"
                      class="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-400 transition hover:bg-white/5 hover:text-rose-300"
                      (click)="doLogout()"
                    >
                      <i-lucide name="log-out" class="h-4 w-4"></i-lucide>
                      Logout
                    </button>
                  </div>
                }
              </div>
            } @else {
              <a routerLink="/login"
                 class="rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white/60 transition hover:text-white">
                Sign In
              </a>
            }

            <!-- Mobile menu button -->
            <button
              type="button"
              class="rounded-lg p-2 text-white/60 md:hidden"
              (click)="mobileOpen.set(!mobileOpen())"
            >
              <i-lucide [name]="mobileOpen() ? 'x' : 'menu'" class="h-5 w-5"></i-lucide>
            </button>
          </div>
        </div>

        <!-- Mobile drawer -->
        @if (mobileOpen()) {
          <div class="mt-3 space-y-1 border-t border-white/10 pt-3 md:hidden">
            @if (auth.isAuthenticated()) {
              <a routerLink="/reporter/dashboard" (click)="mobileOpen.set(false)" class="block rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white">Dashboard</a>
              <a routerLink="/reporter/submit" (click)="mobileOpen.set(false)" class="block rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white">Submit Complaint</a>
              <a routerLink="/reporter/complaints" (click)="mobileOpen.set(false)" class="block rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white">My Complaints</a>
              <button (click)="doLogout()" class="block w-full rounded-lg px-3 py-2 text-left text-sm text-rose-400 hover:text-rose-300">Logout</button>
            } @else {
              <a routerLink="/login" (click)="mobileOpen.set(false)" class="block rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white">Sign In</a>
              <a routerLink="/register" (click)="mobileOpen.set(false)" class="block rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white">Register</a>
            }
          </div>
        }
      </div>
    </nav>
  `,
})
export class NavbarComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly effects = inject(EffectsService);
  private readonly complaintService = inject(ComplaintService);
  private readonly router = inject(Router);
  readonly mobileOpen = signal(false);
  readonly profileOpen = signal(false);
  readonly notifOpen = signal(false);
  readonly recentUpdates = signal<ComplaintSummary[]>([]);
  readonly hidden = signal(false);
  private lastY = 0;

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.complaintService.search({ page: 0, size: 5 }).subscribe({
        next: res => this.recentUpdates.set(res.content),
      });
    }
  }

  toggleNotif(): void {
    const next = !this.notifOpen();
    this.notifOpen.set(next);
    this.profileOpen.set(false);
    if (next && this.auth.isAuthenticated()) {
      this.complaintService.search({ page: 0, size: 5 }).subscribe({
        next: res => this.recentUpdates.set(res.content),
      });
    }
  }

  @HostListener('document:scroll')
  onScroll(): void {
    const y = window.scrollY;
    this.hidden.set(y > 80 && y > this.lastY);
    this.lastY = y;
    if (this.profileOpen()) this.profileOpen.set(false);
    if (this.notifOpen()) this.notifOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(e: MouseEvent): void {
    const t = e.target as HTMLElement;
    if (!t.closest('[data-no-randomize]')) {
      if (this.profileOpen()) this.profileOpen.set(false);
      if (this.notifOpen()) this.notifOpen.set(false);
    }
  }

  doLogout(): void {
    this.profileOpen.set(false);
    this.notifOpen.set(false);
    this.mobileOpen.set(false);
    this.auth.logout();
  }
}
