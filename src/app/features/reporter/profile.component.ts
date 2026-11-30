import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ApiErrorBody } from '../../core/models/api.model';
import { GlassCardComponent } from '../../shared/ui/glass-card.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule, GlassCardComponent],
  template: `
    <div class="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 class="font-display text-3xl font-bold uppercase tracking-tight">Profile & Security</h1>
        <p class="mt-1 text-sm text-white/50">Manage your campus account details and password</p>
      </div>

      <app-glass-card [tilt]="false">
        <div class="p-1">
          <div class="mb-5 flex items-center gap-4">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/15 font-display text-2xl font-bold text-[var(--color-accent)]">
              {{ initials() }}
            </div>
            <div>
              <h2 class="font-display text-xl font-bold">{{ auth.user()?.name }}</h2>
              <p class="text-sm text-white/50">{{ auth.user()?.email }}</p>
            </div>
          </div>

          <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="space-y-4">
            <div>
              <label class="label" for="profileName">Display Name</label>
              <input id="profileName" formControlName="name" class="input" placeholder="Your full name" />
              @if (profileForm.get('name')?.touched && profileForm.get('name')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Name is required</p>
              }
            </div>
            <button
              type="submit"
              [disabled]="savingProfile()"
              class="inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold uppercase tracking-wider text-black transition hover:brightness-110 disabled:opacity-50"
            >
              @if (savingProfile()) {
                <i-lucide name="loader" class="h-4 w-4 animate-spin"></i-lucide>
              }
              Save Profile
            </button>
          </form>
        </div>
      </app-glass-card>

      <app-glass-card [tilt]="false">
        <div class="p-1">
          <h2 class="mb-4 font-display text-lg font-bold uppercase tracking-tight">Change Password</h2>
          <form [formGroup]="passwordForm" (ngSubmit)="savePassword()" class="space-y-4">
            <div>
              <label class="label" for="currentPw">Current Password</label>
              <input id="currentPw" type="password" formControlName="currentPassword" class="input" placeholder="••••••••" />
            </div>
            <div>
              <label class="label" for="newPw">New Password</label>
              <input id="newPw" type="password" formControlName="newPassword" class="input" placeholder="Min. 8 characters" />
              @if (passwordForm.get('newPassword')?.touched && passwordForm.get('newPassword')?.hasError('minlength')) {
                <p class="mt-1 text-xs text-rose-400">Password must be at least 8 characters</p>
              }
            </div>
            <button
              type="submit"
              [disabled]="savingPassword()"
              class="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold uppercase tracking-wider text-white transition hover:border-white/40 disabled:opacity-50"
            >
              @if (savingPassword()) {
                <i-lucide name="loader" class="h-4 w-4 animate-spin"></i-lucide>
              }
              Update Password
            </button>
          </form>
        </div>
      </app-glass-card>
    </div>
  `,
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly savingProfile = signal(false);
  readonly savingPassword = signal(false);

  readonly profileForm = this.fb.nonNullable.group({
    name: [this.auth.user()?.name || '', [Validators.required]],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  initials(): string {
    const name = this.auth.user()?.name || 'U';
    return name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.savingProfile.set(true);
    this.auth.updateProfile(this.profileForm.getRawValue().name).subscribe({
      next: () => {
        this.savingProfile.set(false);
        this.toast.success('Profile updated!');
      },
      error: (err: HttpErrorResponse) => {
        this.savingProfile.set(false);
        const body = err.error as ApiErrorBody | undefined;
        this.toast.error(body?.message || 'Could not update profile');
      },
    });
  }

  savePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.savingPassword.set(true);
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.passwordForm.reset();
        this.toast.success('Password updated!');
      },
      error: (err: HttpErrorResponse) => {
        this.savingPassword.set(false);
        const body = err.error as ApiErrorBody | undefined;
        this.toast.error(body?.message || 'Could not update password');
      },
    });
  }
}
