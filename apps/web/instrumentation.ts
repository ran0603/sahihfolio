import type { Instrumentation } from "next";

// Server-side error tracking.
// Every error Next.js catches in a Server Component, Route Handler, Server
// Action or proxy is logged (picked up by Cloudflare Workers Logs, since
// `observability` is enabled in wrangler.jsonc) and sent to PostHog as an
// `$exception` event so client and server errors land in one place.
//
// Request headers are deliberately not forwarded: they can hold cookies and
// session tokens.

export function register() {}

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  const error = err instanceof Error ? err : new Error(String(err));
  const digest =
    typeof err === "object" && err !== null && "digest" in err
      ? String((err as { digest: unknown }).digest)
      : undefined;

  const path = request.path.split("?")[0];

  console.error(
    JSON.stringify({
      level: "error",
      source: "onRequestError",
      message: error.message,
      digest,
      method: request.method,
      path,
      routePath: context.routePath,
      routeType: context.routeType,
    }),
  );

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (process.env.NODE_ENV !== "production" || !token) return;

  const host = (
    process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com"
  ).replace(/\/$/, "");

  try {
    await fetch(`${host}/i/v0/e/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: token,
        event: "$exception",
        distinct_id: "server",
        properties: {
          $process_person_profile: false,
          $exception_list: [
            {
              type: error.name,
              value: error.message,
              mechanism: { handled: false, synthetic: false },
              stacktrace: { type: "raw", frames: [] },
            },
          ],
          $exception_message: error.message,
          $exception_stack_trace_raw: error.stack,
          digest,
          method: request.method,
          path,
          routePath: context.routePath,
          routeType: context.routeType,
          renderSource: context.renderSource,
          runtime: "server",
        },
      }),
    });
  } catch {
    // Never let error reporting raise a second error.
  }
};
