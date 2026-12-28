"use client";

/** The last resort, when even the root layout fails: no fonts, no shared components. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN">
      <body style={{ fontFamily: "system-ui, sans-serif", color: "#13203b", textAlign: "center", padding: "20vh 20px" }}>
        <title>Something went wrong | Streion</title>
        <h1>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button type="button" onClick={() => retry()} style={{ padding: "12px 24px", borderRadius: 999, border: 0, background: "#13203b", color: "#fff", font: "inherit" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
