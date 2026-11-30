import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ComplaintService } from '../../core/services/complaint.service';
import { CatalogService } from '../../core/services/catalog.service';
import { ToastService } from '../../core/services/toast.service';
import { Category } from '../../core/models/catalog.model';
import { ComplaintSummary } from '../../core/models/complaint.model';
import { PRIORITY_META, Priority } from '../../core/models/enums';
import { GlassCardComponent } from '../../shared/ui/glass-card.component';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from '../../core/models/api.model';

@Component({
  selector: 'app-submit-complaint',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule, GlassCardComponent],
  template: `
    <div class="mx-auto max-w-2xl">
      @if (!submitted()) {
        <!-- Form -->
        <div class="mb-6">
          <h1 class="font-display text-3xl font-bold uppercase tracking-tight">Submit Complaint</h1>
          <p class="mt-1 text-sm text-white/50">Describe your issue so the campus support team can follow up</p>
        </div>

        <app-glass-card [tilt]="false">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5 p-1">
            <div>
              <label class="label">Title</label>
              <input formControlName="title" class="input" placeholder="Brief summary of your complaint" maxlength="200">
              <div class="mt-1 flex justify-between">
                @if (form.get('title')?.touched && form.get('title')?.hasError('required')) {
                  <p class="text-xs text-rose-400">Title is required</p>
                } @else {
                  <span></span>
                }
                <span class="text-[10px] text-white/30">{{ form.get('title')?.value?.length || 0 }}/200</span>
              </div>
            </div>

            <div>
              <label class="label">Description</label>
              <textarea formControlName="description" class="input min-h-[120px] resize-y" placeholder="Provide details about the complaint..." maxlength="2000" rows="5"></textarea>
              <div class="mt-1 flex justify-between">
                @if (form.get('description')?.touched && form.get('description')?.hasError('required')) {
                  <p class="text-xs text-rose-400">Description is required</p>
                } @else {
                  <span></span>
                }
                <span class="text-[10px] text-white/30">{{ form.get('description')?.value?.length || 0 }}/2000</span>
              </div>
            </div>

            <div class="grid gap-5 md:grid-cols-2">
              <div>
                <label class="label">Category</label>
                <select formControlName="categoryId" class="input">
                  <option value="" disabled>Select category</option>
                  @for (cat of categories(); track cat.id) {
                    <option [value]="cat.id">{{ cat.name }}</option>
                  }
                </select>
                @if (form.get('categoryId')?.touched && form.get('categoryId')?.hasError('required')) {
                  <p class="mt-1 text-xs text-rose-400">Category is required</p>
                }
              </div>

              <div>
                <label class="label">Priority</label>
                <select formControlName="priority" class="input">
                  <option value="" disabled>Select priority</option>
                  @for (p of priorities; track p) {
                    <option [value]="p">{{ PRIORITY_META[p].label }}</option>
                  }
                </select>
                @if (form.get('priority')?.touched && form.get('priority')?.hasError('required')) {
                  <p class="mt-1 text-xs text-rose-400">Priority is required</p>
                }
              </div>
            </div>

            <div>
              <label class="label">Campus Location</label>
              <input formControlName="location" class="input" placeholder="e.g. Building A, Room 204">
              @if (form.get('location')?.touched && form.get('location')?.hasError('required')) {
                <p class="mt-1 text-xs text-rose-400">Location is required</p>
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
              Submit Complaint
            </button>
          </form>
        </app-glass-card>
      } @else {
        <!-- Success screen -->
        <div class="flex flex-col items-center py-16 text-center">
          <div class="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10">
            <i-lucide name="circle-check" class="h-10 w-10 text-emerald-400"></i-lucide>
          </div>
          <h2 class="font-display text-3xl font-bold uppercase">Complaint Submitted!</h2>
          <p class="mt-2 text-white/50">Your complaint has been received and will be reviewed shortly.</p>
          <div class="mt-6 rounded-xl border border-white/10 bg-white/5 px-6 py-4">
            <p class="text-xs uppercase tracking-wider text-white/40">Reference Number</p>
            <div class="mt-1 flex items-center gap-3">
              <p class="font-display text-2xl font-bold text-[var(--color-accent)]">{{ createdComplaint()?.referenceNo }}</p>
              <button type="button" (click)="copyRef()" title="Copy reference number"
                class="rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white">
                <i-lucide name="copy" class="h-4 w-4"></i-lucide>
              </button>
            </div>
          </div>
          <div class="mt-8 flex gap-4">
            <a [routerLink]="['/reporter/complaints', createdComplaint()?.id]"
               class="rounded-xl bg-[var(--color-accent)] px-6 py-2.5 text-sm font-semibold uppercase tracking-wider text-black transition hover:brightness-110">
              View Complaint
            </a>
            <button type="button" (click)="reset()"
              class="rounded-xl border border-white/15 px-6 py-2.5 text-sm font-semibold uppercase tracking-wider text-white transition hover:border-white/40">
              Submit Another
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class SubmitComplaintComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly complaintService = inject(ComplaintService);
  private readonly catalogService = inject(CatalogService);
  private readonly toast = inject(ToastService);

  readonly categories = signal<Category[]>([]);
  readonly loading = signal(false);
  readonly submitted = signal(false);
  readonly createdComplaint = signal<ComplaintSummary | null>(null);
  readonly serverError = signal('');
  readonly PRIORITY_META = PRIORITY_META;
  readonly priorities: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.maxLength(2000)]],
    categoryId: ['', [Validators.required]],
    location: ['', [Validators.required]],
    priority: ['' as string, [Validators.required]],
  });

  ngOnInit(): void {
    this.catalogService.categories().subscribe(cats => this.categories.set(cats));
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.serverError.set('');
    const v = this.form.getRawValue();
    this.complaintService.create({
      title: v.title,
      description: v.description,
      categoryId: Number(v.categoryId),
      location: v.location,
      priority: v.priority as Priority,
    }).subscribe({
      next: (c) => {
        this.loading.set(false);
        this.createdComplaint.set(c);
        this.submitted.set(true);
        this.toast.success('Complaint submitted successfully!');
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as ApiErrorBody | undefined;
        this.serverError.set(body?.message || 'Failed to submit complaint.');
      },
    });
  }

  copyRef(): void {
    const ref = this.createdComplaint()?.referenceNo;
    if (ref) {
      navigator.clipboard.writeText(ref);
      this.toast.success('Reference number copied!');
    }
  }

  reset(): void {
    this.form.reset();
    this.submitted.set(false);
    this.createdComplaint.set(null);
  }
}
