import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiErrorBody } from '../models/api.model';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) {
        return throwError(() => err);
      }
      const body = (err.error ?? {}) as ApiErrorBody;
      const skip = req.headers.get('X-Skip-Toast') === '1';
      const message = body.message || err.statusText || 'The campus service is unavailable.';

      if (err.status === 401) {
        auth.logout();
        if (!skip) {
          toast.error(message);
        }
      } else if (!skip && err.status !== 0) {
        toast.error(message);
      } else if (!skip && err.status === 0) {
        toast.error('Cannot reach the campus API. Is the backend running on port 8080?');
      }
      return throwError(() => err);
    }),
  );
};
