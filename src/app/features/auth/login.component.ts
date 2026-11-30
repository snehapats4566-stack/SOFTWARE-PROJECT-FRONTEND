import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from '../../core/models/api.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="flex min-h-screen items-center justify-center p-4">
      <div class="app-scrim pointer-events-none fixed inset-0 z-[1]" style="--scrim: 0.3"></div>
      <div class="relative z-[2] w-full max-w-md">
        <div class="glass p-8">
          <div class="mb-6 text-center">
            <a routerLink="/" class="font-display text-2xl font-bold tracking-tight">
              <span class="text-[var(--color-accent)]">SCC</span><span>MS</span>
            </a>
            <h1 class="mt-4 font-display text-3xl font-bold uppercase tracking-tight">Welcome Back</h1>
            <p class="mt-1 text-sm text-white/50">Sign in to your account</p>
          </div>

          <div class="mb-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              (click)="fillDemo()"
              class="chip border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/15 text-[var(--color-accent)] transition hover:bg-[var(--color-accent)]/25"
            >
              <i-lucide name="sparkles" class="h-3 w-3"></i-lucide>
              Fill Demo Student (Aarav Sharma)
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div>
              <label class="label" for="email">Email</label>
              <input id="email" formControlName="email" type="email" class="input" placeholder="you@campus.edu" autocomplete="email">
              @if (form.get('email')?.touched && form.get('email')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Email is required</p>
              }
              @if (form.get('email')?.touched && form.get('email')?.hasError('email')) {
                <p class="mt-1 text-xs text-rose-400">Enter a valid email</p>
              }
            </div>

            <div>
              <label class="label" for="password">Password</label>
              <div class="relative">
                <input id="password" formControlName="password"
                       [type]="showPw() ? 'text' : 'password'"
                       class="input pr-10" placeholder="••••••••" autocomplete="current-password">
                <button type="button" (click)="showPw.set(!showPw())"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                  <i-lucide [name]="showPw() ? 'eye-off' : 'eye'" class="h-4 w-4"></i-lucide>
                </button>
              </div>
              @if (form.get('password')?.touched && form.get('password')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Password is required</p>
              }
            </div>

            @if (serverError()) {
              <p class="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-400">{{ serverError() }}</p>
            }

            <button type="submit" [disabled]="loading()"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-semibold uppercase tracking-wider text-black transition hover:brightness-110 disabled:opacity-50">
              @if (loading()) {
                <i-lucide name="loader" class="h-4 w-4 animate-spin"></i-lucide>
              }
              Sign In
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-white/40">
            Don't have an account?
            <a routerLink="/register" class="text-[var(--color-accent)] hover:underline">Register</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly showPw = signal(false);
  readonly loading = signal(false);
  readonly serverError = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  fillDemo(): void {
    this.form.patchValue({
      email: 'aarav.sharma@campus.edu',
      password: 'campus123',
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.serverError.set('');
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        this.toast.success('Welcome back!');
        void this.router.navigate([this.auth.homeFor()]);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as ApiErrorBody | undefined;
        this.serverError.set(body?.message || 'Login failed. Please check your credentials.');
      },
    });
  }
}
