'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { ErrorState } from '@/components/ui/ErrorState';

export default function MainError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[MainRouteError]', error);
    Sentry.captureException(error);
  }, [error]);

  return (
    <ErrorState
      onRetry={reset}
      title="Something went wrong"
      subtitle="Refresh this section and try again."
    />
  );
}
