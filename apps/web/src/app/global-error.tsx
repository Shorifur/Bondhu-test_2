'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import './globals.css';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[GlobalRouteError]', error);
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="min-h-screen bg-background flex items-center justify-center px-6 text-center">
          <div className="max-w-sm space-y-4">
            <h1 className="text-xl font-bold text-foreground">Something went wrong</h1>
            <p className="text-sm text-muted-foreground">
              The app could not finish loading. Try again.
            </p>
            <button
              onClick={reset}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-bondhu-green text-white hover:opacity-90 transition-opacity"
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
