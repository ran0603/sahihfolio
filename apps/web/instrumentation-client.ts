import posthog from "posthog-js";

// Client-side analytics and error tracking.
// Runs once before hydration (Next.js `instrumentation-client` convention).
// Without this init, every `track()` call in src/lib/analytics.ts is a no-op.

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const apiHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

if (process.env.NODE_ENV === "production" && token) {
  try {
    posthog.init(token, {
      api_host: apiHost,
      defaults: "latest",
      // Anonymous by default: no person profiles unless we identify someone.
      person_profiles: "identified_only",
      respect_dnt: true,
      // Unhandled errors and promise rejections are sent as $exception events.
      capture_exceptions: true,
    });
  } catch (error) {
    console.error("[instrumentation] PostHog init failed", error);
  }
}
