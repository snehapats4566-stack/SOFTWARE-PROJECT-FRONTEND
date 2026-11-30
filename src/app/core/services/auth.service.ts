import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { AuthResponse, SessionUser, UserProfile } from '../models/user.model';
import { ApiService } from './api.service';

const TOKEN_KEY = 'sccms.token';
const USER_KEY = 'sccms.user';
const EXP_KEY = 'sccms.tokenExp';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private expiryTimer: number | null = null;

  readonly user = signal<SessionUser | null>(this.readUser());
  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly isAuthenticated = computed(() => !!this.token() && !!this.user() && !this.isExpired());

  constructor() {
    this.scheduleExpiry();
  }

  login(email: string, password: string) {
    return this.api.post<AuthResponse>('/auth/login', { email, password }).pipe(
      tap((res) => this.persist(res)),
    );
  }

  register(name: string, email: string, password: string) {
    return this.api.post<AuthResponse>('/auth/register', { name, email, password }).pipe(
      tap((res) => this.persist(res)),
    );
  }

  me() {
    return this.api.get<UserProfile>('/auth/me').pipe(
      tap((profile) => {
        const current = this.user();
        if (!current) {
          return;
        }
        this.user.set({
          ...current,
          name: profile.name,
          email: profile.email,
        });
        localStorage.setItem(USER_KEY, JSON.stringify(this.user()));
      }),
    );
  }

  updateProfile(name: string) {
    return this.api.patch<UserProfile>('/auth/profile', { name }).pipe(
      tap((profile) => {
        const current = this.user();
        if (current) {
          this.user.set({ ...current, name: profile.name });
          localStorage.setItem(USER_KEY, JSON.stringify(this.user()));
        }
      }),
    );
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.api.post<void>('/auth/password', { currentPassword, newPassword });
  }

  logout(redirect = true): void {
    this.clear();
    if (redirect) {
      void this.router.navigate(['/login']);
    }
  }

  homeFor(): string {
    return '/reporter/dashboard';
  }

  isExpired(): boolean {
    const exp = Number(localStorage.getItem(EXP_KEY) ?? 0);
    return !!exp && Date.now() >= exp;
  }

  private persist(res: AuthResponse): void {
    const exp = decodeExp(res.token) ?? Date.now() + 86_400_000;
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(EXP_KEY, String(exp));
    const session: SessionUser = {
      userId: res.userId,
      name: res.name,
      email: res.email,
    };
    localStorage.setItem(USER_KEY, JSON.stringify(session));
    this.token.set(res.token);
    this.user.set(session);
    this.scheduleExpiry();
  }

  private clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXP_KEY);
    this.token.set(null);
    this.user.set(null);
    if (this.expiryTimer) {
      window.clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }

  private readUser(): SessionUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as SessionUser;
    } catch {
      return null;
    }
  }

  private scheduleExpiry(): void {
    if (this.expiryTimer) {
      window.clearTimeout(this.expiryTimer);
    }
    const exp = Number(localStorage.getItem(EXP_KEY) ?? 0);
    if (!exp) {
      return;
    }
    const wait = Math.max(0, exp - Date.now());
    this.expiryTimer = window.setTimeout(() => this.logout(), wait);
  }
}

function decodeExp(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return typeof json.exp === 'number' ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}
