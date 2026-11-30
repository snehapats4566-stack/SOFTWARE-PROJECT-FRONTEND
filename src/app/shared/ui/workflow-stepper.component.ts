import { Component, Input } from '@angular/core';
import { ComplaintStatus, STATUS_FLOW, STATUS_META } from '../../core/models/enums';

@Component({
  selector: 'app-workflow-stepper',
  standalone: true,
  template: `
    <ol class="grid grid-cols-2 gap-2 md:grid-cols-6">
      @for (step of STATUS_FLOW; track step; let i = $index) {
        <li
          class="rounded-xl border px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-wider"
          [style.borderColor]="isActive(step) || isDone(step) ? STATUS_META[step].color : 'rgba(255,255,255,0.08)'"
          [style.color]="isActive(step) || isDone(step) ? STATUS_META[step].color : 'rgba(255,255,255,0.35)'"
          [style.background]="isDone(step) ? 'color-mix(in srgb, ' + STATUS_META[step].color + ' 16%, transparent)' : 'transparent'"
        >
          {{ STATUS_META[step].label }}
        </li>
      }
    </ol>
  `,
})
export class WorkflowStepperComponent {
  @Input({ required: true }) current!: ComplaintStatus;
  readonly STATUS_FLOW = STATUS_FLOW;
  readonly STATUS_META = STATUS_META;

  isActive(step: ComplaintStatus): boolean {
    return step === this.current;
  }
  isDone(step: ComplaintStatus): boolean {
    return STATUS_FLOW.indexOf(step) <= STATUS_FLOW.indexOf(this.current);
  }
}
