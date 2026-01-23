"use client";

import { useRouter } from "next/navigation";
import { Card, Button } from "@islamic-dream/ui";

export default function PurchaseCancelPage() {
  const router = useRouter();

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <Card className="p-8 text-center">
        <div className="text-6xl mb-6">&#10060;</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Payment Canceled
        </h1>
        <p className="text-gray-600 mb-8">
          No worries! Your payment was not processed. You can try again whenever
          you&apos;re ready.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button variant="primary" onClick={() => router.push("/purchase")}>
            Try Again
          </Button>
          <Button variant="ghost" onClick={() => router.push("/dictionary")}>
            Back to Dictionary
          </Button>
        </div>
      </Card>
    </div>
  );
}
