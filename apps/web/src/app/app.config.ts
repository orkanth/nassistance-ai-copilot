import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
  isDevMode,
} from "@angular/core";
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from "@angular/router";
import {
  provideHttpClient,
  withInterceptors,
  withFetch,
  withJsonpSupport,
} from "@angular/common/http";
import { provideAnimations } from "@angular/platform-browser/animations";
import { provideServiceWorker } from "@angular/service-worker";
import { appRoutes } from "./app.routes"; 
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { correlationIdInterceptor } from './core/interceptors/correlation-id.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    // Core Angular providers
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),

    // Router with enhanced features
    provideRouter(
      appRoutes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: "top" }),
      withViewTransitions(),
    ),

    // HTTP Client with interceptors
    provideHttpClient(
      withFetch(),
      withJsonpSupport(),
      withInterceptors([
        correlationIdInterceptor, // 1. Trace ID on every request (for NestJS logs & Foundry audits)
        authInterceptor, // 2. Bearer token ONLY for /api requests (Day 5 Entra ID ready)
        errorInterceptor,
      ]),
    ),

    // Animations
    provideAnimations(),

    // Service Worker for PWA (production only)
    provideServiceWorker("ngsw-worker.js", {
      enabled: !isDevMode(),
      registrationStrategy: "registerWhenStable:30000",
    }),
  ],
};
