import { Component, inject, OnInit, signal, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ComplaintService } from '../../core/services/complaint.service';
import { CatalogService } from '../../core/services/catalog.service';
import { ToastService } from '../../core/services/toast.service';
import { ComplaintSummary } from '../../core/models/complaint.model';
import { Category } from '../../core/models/catalog.model';
import { ComplaintStatus, STATUS_FLOW } from '../../core/models/enums';
import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { PriorityChipComponent } from '../../shared/ui/priority-chip.component';
import { PaginationComponent } from '../../shared/ui/pagination.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';
import { GlassCardComponent } from '../../shared/ui/glass-card.component';

@Component({
  selector: 'app-my-complaints',
  standalone: true,
  imports: [RouterLink, FormsModule, LucideAngularModule, StatusBadgeComponent,
    PriorityChipComponent, PaginationComponent, SkeletonComponent, EmptyStateComponent,
    RelativeTimePipe, GlassCardComponent],
  template: `
    <div>
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="font-display text-3xl font-bold uppercase tracking-tight">My Complaints</h1>
          <p class="mt-1 text-sm text-white/50">{{ total() }} total complaints</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            (click)="exportCsv()"
            [disabled]="!complaints().length"
            class="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold uppercase tracking-wider text-white transition hover:border-white/40 disabled:opacity-40"
          >
            <i-lucide name="file-text" class="h-4 w-4 text-[var(--color-cyan)]"></i-lucide>
            Export CSV
          </button>
          <a routerLink="/reporter/submit"
             class="inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold uppercase tracking-wider text-black transition hover:brightness-110">
            <i-lucide name="plus" class="h-4 w-4"></i-lucide> New
          </a>
        </div>
      </div>

      <!-- Filters -->
      <app-glass-card [tilt]="false" class="mb-6">
        <div class="grid gap-3 p-1 sm:grid-cols-2 lg:grid-cols-6">
          <div class="relative lg:col-span-2">
            <i-lucide name="search" class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30"></i-lucide>
            <input class="input pl-10" placeholder="Search title, reference, location..."
                   [ngModel]="searchTerm()" (ngModelChange)="onSearch($event)">
          </div>
          <select class="input" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); page.set(0); load()">
            <option value="">All Status</option>
            @for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }
          </select>
          <select class="input" [ngModel]="priorityFilter()" (ngModelChange)="priorityFilter.set($event); page.set(0); load()">
            <option value="">All Priority</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
          <select class="input" [ngModel]="categoryFilter()" (ngModelChange)="categoryFilter.set($event); page.set(0); load()">
            <option value="">All Categories</option>
            @for (cat of categories(); track cat.id) { <option [value]="cat.id">{{ cat.name }}</option> }
          </select>
          <div class="flex gap-2">
            <input type="date" class="input text-xs" [ngModel]="fromDate()" (ngModelChange)="fromDate.set($event); page.set(0); load()" title="From date" />
            <input type="date" class="input text-xs" [ngModel]="toDate()" (ngModelChange)="toDate.set($event); page.set(0); load()" title="To date" />
          </div>
        </div>
        @if (hasFilters()) {
          <div class="mt-3 flex justify-end px-1">
            <button type="button" (click)="clearFilters()" class="text-xs text-[var(--color-accent)] hover:underline">
              Clear all filters
            </button>
          </div>
        }
      </app-glass-card>

      <!-- Results -->
      @if (loading()) {
        <app-skeleton [count]="5" />
      } @else if (!complaints().length) {
        <app-empty-state title="No complaints found" message="Try adjusting your filters or submit a new complaint." icon="inbox" />
      } @else {
        <div class="space-y-3">
          @for (c of complaints(); track c.id) {
            <a [routerLink]="['/reporter/complaints', c.id]"
               class="glass flex flex-wrap items-center gap-3 p-4 transition hover:border-white/20">
              <div class="min-w-0 flex-1">
                <p class="text-xs text-white/40">{{ c.referenceNo }}</p>
                <p class="truncate font-semibold">{{ c.title }}</p>
                <p class="mt-0.5 text-xs text-white/40">{{ c.categoryName }} · {{ c.location }}</p>
              </div>
              <app-status-badge [status]="c.status" />
              <app-priority-chip [priority]="c.priority" />
              <span class="text-xs text-white/40" [title]="c.createdAt">{{ c.createdAt | relativeTime }}</span>
            </a>
          }
        </div>
        <app-pagination [page]="page()" [totalPages]="totalPages()" [total]="total()" (pageChange)="page.set($event); load()" />
      }
    </div>
  `,
})
export class MyComplaintsComponent implements OnInit, OnDestroy {
  private readonly complaintService = inject(ComplaintService);
  private readonly catalogService = inject(CatalogService);
  private readonly toast = inject(ToastService);

  readonly complaints = signal<ComplaintSummary[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly page = signal(0);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly searchTerm = signal('');
  readonly statusFilter = signal('');
  readonly priorityFilter = signal('');
  readonly categoryFilter = signal('');
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly statuses: ComplaintStatus[] = STATUS_FLOW;

  private readonly searchSubject = new Subject<string>();
  private searchSub = this.searchSubject.pipe(
    debounceTime(300),
    distinctUntilChanged(),
  ).subscribe(q => {
    this.searchTerm.set(q);
    this.page.set(0);
    this.load();
  });

  ngOnInit(): void {
    this.catalogService.categories().subscribe({
      next: cats => this.categories.set(cats),
    });
    this.load();
  }

  ngOnDestroy(): void {
    this.searchSub.unsubscribe();
  }

  onSearch(value: string): void {
    this.searchSubject.next(value);
  }

  hasFilters(): boolean {
    return !!(this.searchTerm() || this.statusFilter() || this.priorityFilter() || this.categoryFilter() || this.fromDate() || this.toDate());
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('');
    this.priorityFilter.set('');
    this.categoryFilter.set('');
    this.fromDate.set('');
    this.toDate.set('');
    this.page.set(0);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.complaintService.search({
      page: this.page(),
      size: 10,
      q: this.searchTerm() || undefined,
      status: this.statusFilter() || undefined,
      priority: this.priorityFilter() || undefined,
      categoryId: this.categoryFilter() ? Number(this.categoryFilter()) : undefined,
      from: this.fromDate() || undefined,
      to: this.toDate() || undefined,
    }).subscribe({
      next: (res) => {
        this.complaints.set(res.content);
        this.total.set(res.totalElements);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  exportCsv(): void {
    const items = this.complaints();
    if (!items.length) return;
    const headers = ['Reference', 'Title', 'Category', 'Location', 'Priority', 'Status', 'Created At'];
    const escape = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = items.map(c => [
      escape(c.referenceNo),
      escape(c.title),
      escape(c.categoryName),
      escape(c.location),
      escape(c.priority),
      escape(c.status),
      escape(c.createdAt),
    ].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sccms-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.toast.success('Complaints exported to CSV!');
  }
}
