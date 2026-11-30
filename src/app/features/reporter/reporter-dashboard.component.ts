import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { ComplaintService } from '../../core/services/complaint.service';
import { ComplaintSummary } from '../../core/models/complaint.model';
import { ComplaintStatus } from '../../core/models/enums';
import { StatCardComponent } from '../../shared/ui/stat-card.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { PriorityChipComponent } from '../../shared/ui/priority-chip.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';
import { GlassCardComponent } from '../../shared/ui/glass-card.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { Chart, ChartConfiguration, ScriptableContext, registerables } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

Chart.register(...registerables);

@Component({
  selector: 'app-reporter-dashboard',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, StatCardComponent, StatusBadgeComponent,
    PriorityChipComponent, SkeletonComponent, EmptyStateComponent, RelativeTimePipe,
    GlassCardComponent, RevealDirective, BaseChartDirective],
  template: `
    <div>
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.25em] text-[var(--color-accent)]">Live Campus Telemetry</p>
          <h1 class="mt-1 font-display text-3xl font-bold uppercase tracking-tight md:text-4xl">Dashboard</h1>
          <p class="mt-1 text-sm text-white/50">Real-time complaint analytics & status tracking</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          @if (totalCount() > 0) {
            <div class="flex items-center gap-2 rounded-xl border border-[#00f5d4]/30 bg-[#00f5d4]/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#00f5d4]">
              <span class="h-2 w-2 animate-pulse rounded-full bg-[#00f5d4]"></span>
              {{ resolutionRate() }}% Resolution Rate
            </div>
          }
          <a routerLink="/reporter/submit"
             class="inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold uppercase tracking-wider text-black shadow-glow transition hover:brightness-110">
            <i-lucide name="plus" class="h-4 w-4"></i-lucide>
            New Complaint
          </a>
        </div>
      </div>

      <!-- KPI Stats -->
      <div class="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4" appReveal>
        <app-stat-card label="Total Filed" [value]="totalCount()" icon="clipboard-list" hint="All campus reports" />
        <app-stat-card label="Active" [value]="inProgressCount()" icon="loader" hint="Assigned & in progress" />
        <app-stat-card label="Resolved" [value]="resolvedCount()" icon="circle-check" hint="Fixed & verified" />
        <app-stat-card label="High / Urgent" [value]="highPriorityCount()" icon="alert-triangle" hint="Priority attention" />
      </div>

      <!-- Row 1: Neon Activity Trend + Neon Status Doughnut -->
      <div class="mb-6 grid gap-6 lg:grid-cols-3">
        <app-glass-card [tilt]="false" class="lg:col-span-2">
          <div class="p-1">
            <div class="mb-4 flex items-center justify-between">
              <div>
                <h2 class="font-display text-lg font-bold uppercase tracking-tight">14-Day Activity Pulse</h2>
                <p class="text-xs text-white/45">Submissions & updates across the last two weeks</p>
              </div>
              <span class="chip border border-[#f967fb]/40 bg-[#f967fb]/15 text-[#f967fb]">Neon Trend</span>
            </div>
            @if (loading()) {
              <app-skeleton [count]="1" />
            } @else if (totalCount()) {
              <div class="h-64">
                <canvas baseChart [data]="trendChartData" [options]="trendOptions" type="line"></canvas>
              </div>
            } @else {
              <div class="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-white/45">
                Activity trend will appear once complaints are filed
              </div>
            }
          </div>
        </app-glass-card>

        <app-glass-card [tilt]="false">
          <div class="p-1">
            <div class="mb-4 flex items-center justify-between">
              <div>
                <h2 class="font-display text-lg font-bold uppercase tracking-tight">Status Mix</h2>
                <p class="text-xs text-white/45">Lifecycle distribution</p>
              </div>
            </div>
            @if (loading()) {
              <app-skeleton [count]="1" />
            } @else if (totalCount()) {
              <div class="relative mx-auto h-64 max-w-[260px]">
                <canvas baseChart [data]="statusChartData" [options]="doughnutOptions" type="doughnut"></canvas>
                <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
                  <span class="font-display text-3xl font-bold text-white">{{ totalCount() }}</span>
                  <span class="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00f5d4]">Reports</span>
                </div>
              </div>
            } @else {
              <div class="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-white/45">
                Your status analytics will appear here
              </div>
            }
          </div>
        </app-glass-card>
      </div>

      <!-- Row 2: Neon Gradient Category Bars + Priority Polar Area -->
      <div class="mb-8 grid gap-6 lg:grid-cols-3">
        <app-glass-card [tilt]="false" class="lg:col-span-2">
          <div class="p-1">
            <div class="mb-4 flex items-center justify-between">
              <div>
                <h2 class="font-display text-lg font-bold uppercase tracking-tight">Complaints by Category</h2>
                <p class="text-xs text-white/45">Gradient volume breakdown across campus domains</p>
              </div>
            </div>
            @if (loading()) {
              <app-skeleton [count]="1" />
            } @else if (totalCount()) {
              <div class="h-64">
                <canvas baseChart [data]="categoryChartData" [options]="barOptions" type="bar"></canvas>
              </div>
            } @else {
              <div class="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-white/45">
                Category trends will appear after you report an issue
              </div>
            }
          </div>
        </app-glass-card>

        <app-glass-card [tilt]="false">
          <div class="p-1">
            <div class="mb-4">
              <h2 class="font-display text-lg font-bold uppercase tracking-tight">Priority Pie Chart</h2>
              <p class="text-xs text-white/45">Neon urgency distribution</p>
            </div>
            @if (loading()) {
              <app-skeleton [count]="1" />
            } @else if (totalCount()) {
              <div class="relative mx-auto h-64 max-w-[260px]">
                <canvas baseChart [data]="priorityChartData" [options]="pieOptions" type="pie"></canvas>
              </div>
            } @else {
              <div class="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-white/45">
                Priority breakdown will appear here
              </div>
            }
          </div>
        </app-glass-card>
      </div>

      <!-- Recent Complaints with Quick Filter Pills -->
      <app-glass-card [tilt]="false">
        <div class="p-1">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 class="font-display text-lg font-bold uppercase tracking-tight">Recent Complaints</h2>
            <div class="flex flex-wrap gap-1.5">
              @for (pill of filterPills; track pill.value) {
                <button
                  type="button"
                  (click)="activePill.set(pill.value)"
                  class="rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider transition"
                  [class]="activePill() === pill.value
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/20 text-[var(--color-accent)]'
                    : 'border-white/10 text-white/50 hover:text-white'"
                >
                  {{ pill.label }}
                </button>
              }
            </div>
          </div>

          @if (loading()) {
            <app-skeleton [count]="3" />
          } @else if (!filteredRecent().length) {
            <app-empty-state title="No complaints in this view" message="Try another status filter or submit a new complaint." icon="inbox" />
          } @else {
            <div class="space-y-3">
              @for (c of filteredRecent(); track c.id) {
                <a [routerLink]="['/reporter/complaints', c.id]"
                   class="flex flex-wrap items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-4 transition hover:border-[var(--color-accent)]/40 hover:bg-white/[0.06]">
                  <div class="min-w-0 flex-1">
                    <p class="text-xs text-white/40">{{ c.referenceNo }} · {{ c.categoryName }}</p>
                    <p class="truncate font-semibold">{{ c.title }}</p>
                  </div>
                  <app-status-badge [status]="c.status" />
                  <app-priority-chip [priority]="c.priority" />
                  <span class="text-xs text-white/40" [title]="c.createdAt">{{ c.createdAt | relativeTime }}</span>
                </a>
              }
            </div>
            <div class="mt-4 text-center">
              <a routerLink="/reporter/complaints" class="text-sm text-[var(--color-accent)] hover:underline">View all {{ totalCount() }} complaints →</a>
            </div>
          }
        </div>
      </app-glass-card>
    </div>
  `,
})
export class ReporterDashboardComponent implements OnInit {
  private readonly complaintService = inject(ComplaintService);
  readonly allComplaints = signal<ComplaintSummary[]>([]);
  readonly loading = signal(true);
  readonly totalCount = signal(0);
  readonly inProgressCount = signal(0);
  readonly resolvedCount = signal(0);
  readonly closedCount = signal(0);
  readonly highPriorityCount = signal(0);
  readonly activePill = signal<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');

  readonly filterPills: { label: string; value: 'ALL' | 'OPEN' | 'RESOLVED' }[] = [
    { label: 'All', value: 'ALL' },
    { label: 'Active', value: 'OPEN' },
    { label: 'Resolved / Closed', value: 'RESOLVED' },
  ];

  readonly resolutionRate = computed(() => {
    const total = this.totalCount();
    if (!total) return 0;
    return Math.round(((this.resolvedCount() + this.closedCount()) / total) * 100);
  });

  readonly filteredRecent = computed(() => {
    const pill = this.activePill();
    const list = this.allComplaints().filter(c => {
      if (pill === 'OPEN') return ['SUBMITTED', 'ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS'].includes(c.status);
      if (pill === 'RESOLVED') return ['RESOLVED', 'CLOSED'].includes(c.status);
      return true;
    });
    return list.slice(0, 6);
  });

  trendChartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  statusChartData: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };
  categoryChartData: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  priorityChartData: ChartConfiguration<'pie'>['data'] = { labels: [], datasets: [] };

  readonly trendOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(10, 12, 22, 0.92)',
        borderColor: 'rgba(249, 103, 251, 0.45)',
        borderWidth: 1,
        titleColor: '#f967fb',
        bodyColor: '#f4f5fb',
        padding: 10,
      },
    },
    scales: {
      x: { ticks: { color: '#9aa0b5', font: { size: 11 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
      y: { beginAtZero: true, ticks: { color: '#9aa0b5', stepSize: 1, precision: 0 }, grid: { color: 'rgba(255,255,255,0.06)' } },
    },
  };

  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '72%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#cbd5e1', padding: 12, usePointStyle: true, pointStyle: 'circle', font: { size: 11 } },
      },
      tooltip: {
        backgroundColor: 'rgba(10, 12, 22, 0.92)',
        borderColor: 'rgba(0, 245, 212, 0.45)',
        borderWidth: 1,
      },
    },
  };

  readonly barOptions: ChartConfiguration<'bar'>['options'] = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(10, 12, 22, 0.92)',
        borderColor: 'rgba(105, 88, 213, 0.5)',
        borderWidth: 1,
      },
    },
    scales: {
      x: { beginAtZero: true, ticks: { color: '#9aa0b5', stepSize: 1, precision: 0 }, grid: { color: 'rgba(255,255,255,0.06)' } },
      y: { ticks: { color: '#e2e8f0', font: { size: 11 } }, grid: { display: false } },
    },
  };

  readonly pieOptions: ChartConfiguration<'pie'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#cbd5e1', padding: 12, usePointStyle: true, pointStyle: 'circle', font: { size: 11 } },
      },
      tooltip: {
        backgroundColor: 'rgba(10, 12, 22, 0.92)',
        borderColor: 'rgba(249, 103, 251, 0.5)',
        borderWidth: 1,
      },
    },
  };

  ngOnInit(): void {
    this.complaintService.search({ page: 0, size: 100 }).subscribe({
      next: (page) => {
        const all = page.content;
        this.allComplaints.set(all);
        this.totalCount.set(page.totalElements);
        this.inProgressCount.set(all.filter(c => ['SUBMITTED', 'ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS'].includes(c.status)).length);
        this.resolvedCount.set(all.filter(c => c.status === 'RESOLVED').length);
        this.closedCount.set(all.filter(c => c.status === 'CLOSED').length);
        this.highPriorityCount.set(all.filter(c => c.priority === 'HIGH' || c.priority === 'URGENT').length);
        this.buildCharts(all);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private buildCharts(complaints: ComplaintSummary[]): void {
    // 1. 14-day neon gradient spline trend
    const dayLabels: string[] = [];
    const dayCounts: number[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayLabels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
      dayCounts.push(complaints.filter(c => c.createdAt.slice(0, 10) === key).length);
    }

    this.trendChartData = {
      labels: dayLabels,
      datasets: [{
        label: 'Complaints',
        data: dayCounts,
        fill: true,
        tension: 0.42,
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: '#00f5d4',
        pointBorderColor: '#05060a',
        pointBorderWidth: 2,
        borderColor: (ctx: ScriptableContext<'line'>) => {
          const chart = ctx.chart;
          const area = chart.chartArea;
          if (!area) return '#f967fb';
          const grad = chart.ctx.createLinearGradient(area.left, 0, area.right, 0);
          grad.addColorStop(0, '#f967fb');
          grad.addColorStop(0.5, '#6958d5');
          grad.addColorStop(1, '#00f5d4');
          return grad;
        },
        backgroundColor: (ctx: ScriptableContext<'line'>) => {
          const chart = ctx.chart;
          const area = chart.chartArea;
          if (!area) return 'rgba(249, 103, 251, 0.2)';
          const grad = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
          grad.addColorStop(0, 'rgba(249, 103, 251, 0.38)');
          grad.addColorStop(0.55, 'rgba(105, 88, 213, 0.14)');
          grad.addColorStop(1, 'rgba(0, 245, 212, 0.0)');
          return grad;
        },
      }],
    };

    // 2. Neon Status Doughnut
    const statusOrder: ComplaintStatus[] = ['SUBMITTED', 'ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    const statusNeon = ['#00f5d4', '#a855f7', '#38bdf8', '#ffbe0b', '#53bc28', '#64748b'];
    const statusNames = ['Submitted', 'Assigned', 'Acknowledged', 'In Progress', 'Resolved', 'Closed'];
    const statusCounts = statusOrder.map(s => complaints.filter(c => c.status === s).length);
    const activeIdx = statusCounts.map((count, i) => (count > 0 ? i : -1)).filter(i => i >= 0);

    this.statusChartData = {
      labels: activeIdx.map(i => statusNames[i]),
      datasets: [{
        data: activeIdx.map(i => statusCounts[i]),
        backgroundColor: activeIdx.map(i => statusNeon[i]),
        borderColor: '#070911',
        borderWidth: 3,
        hoverOffset: 10,
      }],
    };

    // 3. Neon Gradient Category Horizontal Bar
    const categoryCounts = new Map<string, number>();
    for (const c of complaints) {
      categoryCounts.set(c.categoryName, (categoryCounts.get(c.categoryName) || 0) + 1);
    }
    const categoryEntries = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]);
    const barPairs: [string, string][] = [
      ['#f967fb', '#6958d5'],
      ['#00f5d4', '#3b82f6'],
      ['#fe8a2e', '#ff008a'],
      ['#53bc28', '#00f5d4'],
      ['#ffbe0b', '#fe8a2e'],
      ['#a855f7', '#ec4899'],
    ];

    this.categoryChartData = {
      labels: categoryEntries.map(([cat]) => cat),
      datasets: [{
        data: categoryEntries.map(([, count]) => count),
        borderRadius: 10,
        borderSkipped: false,
        barThickness: 18,
        backgroundColor: (ctx: ScriptableContext<'bar'>) => {
          const chart = ctx.chart;
          const area = chart.chartArea;
          const [c1, c2] = barPairs[ctx.dataIndex % barPairs.length];
          if (!area) return c1;
          const grad = chart.ctx.createLinearGradient(area.left, 0, area.right, 0);
          grad.addColorStop(0, c1);
          grad.addColorStop(1, c2);
          return grad;
        },
      }],
    };

    // 4. Neon Priority Pie Chart
    const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
    const priorityLabels = ['Low', 'Medium', 'High', 'Urgent'];
    const priorityFills = [
      '#00f5d4',
      '#7c3aed',
      '#fe8a2e',
      '#ff008a',
    ];

    this.priorityChartData = {
      labels: priorityLabels,
      datasets: [{
        data: priorities.map(p => complaints.filter(c => c.priority === p).length),
        backgroundColor: priorityFills,
        borderColor: '#070911',
        borderWidth: 3,
        hoverOffset: 10,
      }],
    };
  }
}
