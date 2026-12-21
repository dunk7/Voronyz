/**
 * Hard time-box for layout/SSR helpers so a slow DB never OOMs or
 * 504/500s Netlify serverless cold starts.
 */

export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  fallback: T,
  label = "ssr"
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => {
          console.warn(`[ssrSafe] ${label} timed out after ${ms}ms — using fallback`);
          resolve(fallback);
        }, ms);
      }),
    ]);
  } catch (err) {
    console.error(`[ssrSafe] ${label} failed:`, err);
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
