import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="band field missing">
      <h1>This page doesn’t exist.</h1>
      <p>The link may be out of date. Everything is on the home page.</p>
      <Link href="/" className="btn go">
        Go to the home page
      </Link>
    </main>
  );
}
