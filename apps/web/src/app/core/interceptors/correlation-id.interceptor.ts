import { HttpInterceptorFn } from '@angular/common/http';

export const correlationIdInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api')) {
    return next(req);
  }

  const requestId = crypto.randomUUID();
  return next(
    req.clone({
      setHeaders: { 'x-correlation-id': requestId },
    })
  );
};