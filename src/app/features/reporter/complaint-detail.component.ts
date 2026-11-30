import { Component, inject, OnInit, signal, Input } from '@angular/core';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ComplaintService } from '../../core/services/complaint.service';
import { ToastService } from '../../core/services/toast.service';
import { ComplaintDetail } from '../../core/models/complaint.model';
import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { PriorityChipComponent } from '../../shared/ui/priority-chip.component';
import { WorkflowStepperComponent } from '../../shared/ui/workflow-stepper.component';
import { TimelineComponent } from '../../shared/ui/timeline.component';
import { StarRatingComponent } from '../../shared/ui/star-rating.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { GlassCardComponent } from '../../shared/ui/glass-card.component';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';

@Component({
  selector: 'app-complaint-detail',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule, StatusBadgeComponent,
    PriorityChipComponent, WorkflowStepperComponent, TimelineComponent,
    StarRatingComponent, SkeletonComponent, GlassCardComponent, RelativeTimePipe],
  template: `
    <div class="mx-auto max-w-3xl">
      @if (loading()) {
        <app-skeleton [count]="6" />
      } @else if (complaint()) {
        <!-- Header -->
        <div class="mb-6">
          <p class="text-xs uppercase tracking-wider text-white/40">{{ complaint()!.summary.referenceNo }}</p>
          <h1 class="mt-1 font-display text-2xl font-bold md:text-3xl">{{ complaint()!.summary.title }}</h1>
          <div class="mt-3 flex flex-wrap gap-2">
            <app-status-badge [status]="complaint()!.summary.status" />
            <app-priority-chip [priority]="complaint()!.summary.priority" />
          </div>
        </div>

        <!-- Workflow Stepper -->
        <div class="mb-6">
          <app-workflow-stepper [current]="complaint()!.summary.status" />
        </div>

        <!-- Info -->
        <app-glass-card [tilt]="false" class="mb-6">
          <div class="grid gap-4 p-1 md:grid-cols-2">
            <div>
              <p class="label">Category</p>
              <p>{{ complaint()!.summary.categoryName }}</p>
            </div>
            <div>
              <p class="label">Location</p>
              <p>{{ complaint()!.summary.location }}</p>
            </div>
            <div>
              <p class="label">Submitted</p>
              <p [title]="complaint()!.summary.createdAt">{{ complaint()!.summary.createdAt | relativeTime }}</p>
            </div>
          </div>
        </app-glass-card>

        <!-- Description -->
        <app-glass-card [tilt]="false" class="mb-6">
          <div class="p-1">
            <h2 class="label">Description</h2>
            <p class="whitespace-pre-wrap text-sm text-white/70">{{ complaint()!.description }}</p>
          </div>
        </app-glass-card>

        <!-- Resolution Notes -->
        @if (complaint()!.summary.status === 'RESOLVED' || complaint()!.summary.status === 'CLOSED') {
          @if (getResolutionNotes()) {
            <app-glass-card [tilt]="false" class="mb-6">
              <div class="p-1">
                <h2 class="label">Resolution Notes</h2>
                <p class="whitespace-pre-wrap text-sm text-white/70">{{ getResolutionNotes() }}</p>
              </div>
            </app-glass-card>
          }
        }

        <!-- Feedback -->
        @if ((complaint()!.summary.status === 'RESOLVED' || complaint()!.summary.status === 'CLOSED') && !complaint()!.feedback) {
          <app-glass-card [tilt]="false" class="mb-6">
            <div class="p-1">
              <h2 class="mb-3 font-display text-lg font-bold">Rate this Resolution</h2>
              <form [formGroup]="feedbackForm" (ngSubmit)="submitFeedback()" class="space-y-4">
                <div>
                  <app-star-rating [value]="feedbackRating()" (valueChange)="feedbackRating.set($event)" />
                </div>
                <div>
                  <label class="label">Comments (optional)</label>
                  <textarea formControlName="comments" class="input" rows="3" placeholder="Share your experience..."></textarea>
                </div>
                <button type="submit" [disabled]="feedbackLoading() || feedbackRating() === 0"
                  class="inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold uppercase tracking-wider text-black transition hover:brightness-110 disabled:opacity-50">
                  @if (feedbackLoading()) {
                    <i-lucide name="loader" class="h-4 w-4 animate-spin"></i-lucide>
                  }
                  Submit Feedback
                </button>
              </form>
            </div>
          </app-glass-card>
        }
        @if (complaint()!.feedback) {
          <app-glass-card [tilt]="false" class="mb-6">
            <div class="p-1">
              <h2 class="label">Your Feedback</h2>
              <app-star-rating [value]="complaint()!.feedback!.rating" [readonly]="true" />
              @if (complaint()!.feedback!.comments) {
                <p class="mt-2 text-sm text-white/70">{{ complaint()!.feedback!.comments }}</p>
              }
            </div>
          </app-glass-card>
        }

        <!-- Close button -->
        @if (complaint()!.summary.status === 'RESOLVED') {
          <div class="mb-6">
            <button type="button" (click)="closeComplaint()" [disabled]="actionLoading()"
              class="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold uppercase tracking-wider text-white transition hover:border-white/40 disabled:opacity-50">
              @if (actionLoading()) {
                <i-lucide name="loader" class="h-4 w-4 animate-spin"></i-lucide>
              }
              <i-lucide name="lock" class="h-4 w-4"></i-lucide>
              Close Complaint
            </button>
          </div>
        }

        <!-- Timeline -->
        <app-glass-card [tilt]="false">
          <div class="p-1">
            <h2 class="mb-4 font-display text-lg font-bold">Status History</h2>
            <app-timeline [items]="complaint()!.history" />
          </div>
        </app-glass-card>
      }
    </div>
  `,
})
export class ComplaintDetailComponent implements OnInit {
  @Input() id!: string;
  private readonly complaintService = inject(ComplaintService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly complaint = signal<ComplaintDetail | null>(null);
  readonly loading = signal(true);
  readonly feedbackRating = signal(0);
  readonly feedbackLoading = signal(false);
  readonly actionLoading = signal(false);

  readonly feedbackForm = this.fb.group({
    comments: [''],
  });

  ngOnInit(): void {
    this.loadComplaint();
  }

  private loadComplaint(): void {
    this.loading.set(true);
    this.complaintService.get(Number(this.id)).subscribe({
      next: (c) => { this.complaint.set(c); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  getResolutionNotes(): string | null {
    const hist = this.complaint()?.history || [];
    const resolved = hist.filter(h => h.newStatus === 'RESOLVED');
    return resolved.length ? (resolved[resolved.length - 1].notes || null) : null;
  }

  submitFeedback(): void {
    this.feedbackLoading.set(true);
    this.complaintService.feedback(Number(this.id), this.feedbackRating(), this.feedbackForm.value.comments || undefined).subscribe({
      next: (c) => {
        this.complaint.set(c);
        this.feedbackLoading.set(false);
        this.toast.success('Thank you for your feedback!');
      },
      error: () => this.feedbackLoading.set(false),
    });
  }

  closeComplaint(): void {
    this.actionLoading.set(true);
    this.complaintService.close(Number(this.id)).subscribe({
      next: (c) => {
        this.complaint.set(c);
        this.actionLoading.set(false);
        this.toast.success('Complaint closed.');
      },
      error: () => this.actionLoading.set(false),
    });
  }
}
