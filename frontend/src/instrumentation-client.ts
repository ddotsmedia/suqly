// The Sentry SDK is large, so it is only downloaded when error reporting is switched on.
// With it off (the default), pages ship without it and avoid its main-thread cost.
type SentryModule = typeof import('@sentry/nextjs');

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
let sentry: SentryModule | null = null;

if (dsn && process.env.NEXT_PUBLIC_ENABLE_SENTRY === 'true') {
  void import('@sentry/nextjs').then((mod) => {
    mod.init({ dsn, environment: process.env.NODE_ENV, tracesSampleRate: 0 });
    sentry = mod;
  });
}

export function onRouterTransitionStart(...args: Parameters<SentryModule['captureRouterTransitionStart']>) {
  sentry?.captureRouterTransitionStart(...args);
}
