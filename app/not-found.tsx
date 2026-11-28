import Link from "next/link";

export default function NotFound() {
  return (
    <div className="authwrap">
      <div className="fcard auth">
        <h1>Page not found</h1>
        <p className="hint">The page you’re looking for doesn’t exist.</p>
        <Link className="btn" href="/">Back to home</Link>
      </div>
    </div>
  );
}
