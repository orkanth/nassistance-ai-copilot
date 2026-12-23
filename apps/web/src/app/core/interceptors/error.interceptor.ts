import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && req.url.startsWith('/api')) {
        void router.navigate(['/settings'], { queryParams: { tab: 'security' } });
      }

      const message =
        err.status === 429
          ? 'Too many requests to NAssistance AI. Please wait a moment and try again.'
          : err.error?.message || 'Unable to complete request. Please try again.';

      return throwError(() => ({ status: err.status, message }));
    })
  );
};