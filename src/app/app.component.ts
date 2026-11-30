import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TubesBackgroundComponent } from './layout/tubes-background.component';
import { ToastHostComponent } from './shared/ui/toast-host.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, TubesBackgroundComponent, ToastHostComponent],
  template: `
    <app-tubes-background />
    <router-outlet />
    <app-toast-host />
  `,
  styles: `
    :host { display: block; min-height: 100vh; }
  `,
})
export class AppComponent {}
