import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from '../../core/models/api.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="flex min-h-screen items-center justify-center p-4">
      <div class="app-scrim pointer-events-none fixed inset-0 z-[1]" style="--scrim: 0.3"></div>
      <div class="relative z-[2] w-full max-w-md">
        <div class="glass p-8">
          <div class="mb-8 text-center">
            <a routerLink="/" class="font-display text-2xl font-bold tracking-tight">
              <span class="text-[var(--color-accent)]">SCC</span><span>MS</span>
            </a>
            <h1 class="mt-4 font-display text-3xl font-bold uppercase tracking-tight">Create Account</h1>
            <p class="mt-1 text-sm text-white/50">Create your student account to report and track campus issues</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4" [class.shake]="shakeForm()">
            <div>
              <label class="label" for="name">Full Name</label>
              <input id="name" formControlName="name" class="input" placeholder="John Doe" autocomplete="name">
              @if (form.get('name')?.touched && form.get('name')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Name is required</p>
              }
            </div>

            <div>
              <label class="label" for="regEmail">Email</label>
              <input id="regEmail" formControlName="email" type="email" class="input" placeholder="you@campus.edu" autocomplete="email">
              @if (form.get('email')?.touched && form.get('email')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Email is required</p>
              }
              @if (form.get('email')?.touched && form.get('email')?.hasError('email')) {
                <p class="mt-1 text-xs text-rose-400">Enter a valid email</p>
              }
            </div>

            <div>
              <label class="label" for="regPw">Password</label>
              <div class="relative">
                <input id="regPw" formControlName="password"
                       [type]="showPw() ? 'text' : 'password'"
                       class="input pr-10" placeholder="Min. 8 characters" autocomplete="new-password">
                <button type="button" (click)="showPw.set(!showPw())"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                  <i-lucide [name]="showPw() ? 'eye-off' : 'eye'" class="h-4 w-4"></i-lucide>
                </button>
              </div>
              @if (form.get('password')?.touched && form.get('password')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Password is required</p>
              }
              @if (form.get('password')?.touched && form.get('password')?.hasError('minlength')) {
                <p class="mt-1 text-xs text-rose-400">Password must be at least 8 characters</p>
              }
              <!-- Strength meter -->
              @if (form.get('password')?.value) {
                <div class="mt-2 flex gap-1">
                  @for (bar of [1,2,3,4]; track bar) {
                    <div class="h-1 flex-1 rounded-full transition-colors"
                         [class]="bar <= strength() ? strengthColor() : 'bg-white/10'"></div>
                  }
                </div>
                <p class="mt-1 text-[10px] uppercase tracking-wider" [class]="strengthTextColor()">{{ strengthLabel() }}</p>
              }
            </div>

            <div>
              <label class="label" for="confirm">Confirm Password</label>
              <input id="confirm" formControlName="confirmPassword"
                     [type]="showPw() ? 'text' : 'password'"
                     class="input" placeholder="Re-enter password" autocomplete="new-password">
              @if (form.get('confirmPassword')?.touched && form.get('confirmPassword')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Please confirm your password</p>
              }
              @if (form.get('confirmPassword')?.touched && form.hasError('mismatch')) {
                <p class="mt-1 text-xs text-rose-400">Passwords do not match</p>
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
              Create Account
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-white/40">
            Already have an account?
            <a routerLink="/login" class="text-[var(--color-accent)] hover:underline">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly showPw = signal(false);
  readonly loading = signal(false);
  readonly serverError = signal('');
  readonly shakeForm = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  }, { validators: [this.matchPasswords] });

  matchPasswords(control: AbstractControl): ValidationErrors | null {
    const pw = control.get('password')?.value;
    const confirm = control.get('confirmPassword')?.value;
    return pw && confirm && pw !== confirm ? { mismatch: true } : null;
  }

  strength(): number {
    const pw: string = this.form.get('password')?.value || '';
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  }

  strengthColor(): string {
    const s = this.strength();
    if (s <= 1) return 'bg-rose-500';
    if (s === 2) return 'bg-amber-500';
    if (s === 3) return 'bg-yellow-400';
    return 'bg-emerald-400';
  }

  strengthTextColor(): string {
    const s = this.strength();
    if (s <= 1) return 'text-rose-400';
    if (s === 2) return 'text-amber-400';
    if (s === 3) return 'text-yellow-300';
    return 'text-emerald-400';
  }

  strengthLabel(): string {
    const s = this.strength();
    if (s <= 1) return 'Weak';
    if (s === 2) return 'Fair';
    if (s === 3) return 'Good';
    return 'Strong';
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.shakeForm.set(true);
      setTimeout(() => this.shakeForm.set(false), 500);
      return;
    }
    this.loading.set(true);
    this.serverError.set('');
    const { name, email, password } = this.form.getRawValue();
    this.auth.register(name, email, password).subscribe({
      next: () => {
        this.toast.success('Account created!');
        void this.router.navigate([this.auth.homeFor()]);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as ApiErrorBody | undefined;
        this.serverError.set(body?.message || 'Registration failed. Please try again.');
      },
    });
  }
}
