"use client";

import { FormEvent, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const DISMISS_KEY = "voronyz-drop-alert-dismissed";
const SIGNED_KEY = "voronyz-drop-alert-signed";

/**
 * Clean, non-modal email capture for drop alerts + DROP10 welcome code.
 * Dismissible; never blocks the page on load.
 */
export default function DropAlertBar() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
      if (localStorage.getItem(SIGNED_KEY) === "1") return;
      setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  if (
    !visible ||
    pathname?.startsWith("/orders") ||
    pathname?.startsWith("/message") ||
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/cart")
  ) {
    return null;
  }

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setVisible(false);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === "loading") return;
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          source: "drop-alerts-bar",
          company: "", // honeypot
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        code?: string;
      };
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Something went wrong.");
        return;
      }
      try {
        localStorage.setItem(SIGNED_KEY, "1");
      } catch {
        // ignore
      }
      setStatus("done");
      setMessage(
        data.message ||
          `You're on the list. Use ${data.code || "DROP10"} for 10% off your first pair.`,
      );
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="border-t border-black/10 bg-neutral-950 text-white">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3 sm:items-center sm:gap-6 sm:px-6">
        <div className="min-w-0 flex-1 space-y-3 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:space-y-0">
          <div className="min-w-0">
            <p className="text-sm font-medium tracking-wide">
              Drop alerts &amp; 10% off your first pair
            </p>
            {status === "done" ? (
              <p className="mt-0.5 text-xs text-white/70">{message}</p>
            ) : (
              <p className="mt-0.5 text-xs text-white/55">
                Be first when new 3D-printed footwear drops. Code: DROP10.
              </p>
            )}
            {status === "error" && message ? (
              <p className="mt-1 text-xs text-red-300">{message}</p>
            ) : null}
          </div>

          {status !== "done" ? (
            <form
              onSubmit={onSubmit}
              className="flex w-full max-w-md flex-col gap-2 sm:flex-row sm:items-center"
            >
              <label className="sr-only" htmlFor="drop-alert-email">
                Email
              </label>
              <input
                id="drop-alert-email"
                type="email"
                name="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="h-10 flex-1 border border-white/20 bg-transparent px-3 text-sm text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none"
              />
              <input
                type="text"
                name="company"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[9999px] h-0 w-0 opacity-0"
                defaultValue=""
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="h-10 shrink-0 bg-white px-4 text-xs font-semibold uppercase tracking-wider text-black hover:bg-neutral-200 disabled:opacity-60"
              >
                {status === "loading" ? "…" : "Notify me"}
              </button>
            </form>
          ) : null}
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss drop alerts"
          className="shrink-0 pt-0.5 text-white/45 hover:text-white"
        >
          <span aria-hidden className="text-lg leading-none">
            ×
          </span>
        </button>
      </div>
    </div>
  );
}
