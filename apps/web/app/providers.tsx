"use client";

import { type ReactNode, useState } from "react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { I18nProvider } from "@islamic-dream/i18n";

interface ProvidersProps {
  children: ReactNode;
}

const queryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
};

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(() => new QueryClient(queryClientConfig));

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider defaultLanguage="en">
        {children}
      </I18nProvider>
    </QueryClientProvider>
  );
}
