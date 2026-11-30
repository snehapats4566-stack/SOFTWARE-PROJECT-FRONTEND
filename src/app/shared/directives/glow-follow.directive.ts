import { Directive, ElementRef, HostListener, inject } from '@angular/core';

@Directive({
  selector: '[appGlowFollow]',
  standalone: true,
})
export class GlowFollowDirective {
  private readonly el = inject(ElementRef<HTMLElement>);

  constructor() {
    this.el.nativeElement.style.position ||= 'relative';
  }

  @HostListener('mousemove', ['$event'])
  onMove(event: MouseEvent): void {
    const rect = this.el.nativeElement.getBoundingClientRect();
    this.el.nativeElement.style.setProperty('--gx', `${event.clientX - rect.left}px`);
    this.el.nativeElement.style.setProperty('--gy', `${event.clientY - rect.top}px`);
  }
}
