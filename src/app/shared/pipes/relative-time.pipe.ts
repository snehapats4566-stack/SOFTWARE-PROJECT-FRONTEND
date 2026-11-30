import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'relativeTime', standalone: true })
export class RelativeTimePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    if (!value) {
      return '—';
    }
    const date = typeof value === 'string' ? new Date(value) : value;
    const diff = Date.now() - date.getTime();
    const min = Math.round(diff / 60000);
    if (Math.abs(min) < 1) {
      return 'just now';
    }
    if (Math.abs(min) < 60) {
      return `${min}m ago`;
    }
    const hr = Math.round(min / 60);
    if (Math.abs(hr) < 24) {
      return `${hr}h ago`;
    }
    const day = Math.round(hr / 24);
    if (Math.abs(day) < 14) {
      return `${day}d ago`;
    }
    return date.toLocaleDateString();
  }
}
