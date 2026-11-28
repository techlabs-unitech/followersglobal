"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="authwrap">
      <div className="fcard auth">
        <h1>Something went wrong</h1>
        <p className="hint">Please try again. {error.digest ? `Reference: ${error.digest}` : ""}</p>
        <button className="go" onClick={reset}>Try again</button>
      </div>
    </div>
  );
}
