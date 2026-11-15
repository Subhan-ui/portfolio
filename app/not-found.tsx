export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-mist px-6 text-ink">
      <div className="max-w-md text-center">
        <h1 className="display-sm text-5xl">This page doesn&apos;t exist.</h1>
        <p className="mt-4 text-ink/70">The link may be out of date. Everything is on the home page.</p>
        <a href="/" className="btn-primary mt-8">
          Go to the home page
        </a>
      </div>
    </main>
  );
}
