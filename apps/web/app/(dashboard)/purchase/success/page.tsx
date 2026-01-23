"use client";

import { useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { Card, Button } from "@islamic-dream/ui";
import { useQueryClient } from "@tanstack/react-query";

function PurchaseSuccessContent() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Invalidate entitlements to refresh credit count
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["entitlements"] });
  }, [queryClient]);

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <Card className="p-8 text-center">
        <div className="text-6xl mb-6">&#9989;</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Payment Successful!
        </h1>
        <p className="text-gray-600 mb-8">
          Your interpretation credit has been added to your account. You can now
          submit a dream for interpretation.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button variant="primary" onClick={() => router.push("/dreams/submit")}>
            Interpret a Dream
          </Button>
          <Button variant="ghost" onClick={() => router.push("/purchases")}>
            View Purchase History
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function PurchaseSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto py-12 px-4">
          <Card className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto" />
          </Card>
        </div>
      }
    >
      <PurchaseSuccessContent />
    </Suspense>
  );
}
