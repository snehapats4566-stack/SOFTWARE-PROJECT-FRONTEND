import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout.component';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then(m => m.LandingComponent),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register.component').then(m => m.RegisterComponent),
  },
  {
    path: 'reporter',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/reporter/reporter-dashboard.component').then(m => m.ReporterDashboardComponent),
      },
      {
        path: 'submit',
        loadComponent: () =>
          import('./features/reporter/submit-complaint.component').then(m => m.SubmitComplaintComponent),
      },
      {
        path: 'complaints',
        loadComponent: () =>
          import('./features/reporter/my-complaints.component').then(m => m.MyComplaintsComponent),
      },
      {
        path: 'complaints/:id',
        loadComponent: () =>
          import('./features/reporter/complaint-detail.component').then(m => m.ComplaintDetailComponent),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/reporter/profile.component').then(m => m.ProfileComponent),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/not-found.component').then(m => m.NotFoundComponent),
  },
];
