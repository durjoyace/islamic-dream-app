"use client";

import { useState } from "react";
import { Card, Button } from "@islamic-dream/ui";
import { useEntitlements } from "@islamic-dream/api-client";

export default function PurchasePage() {
  const { data: entitlements } = useEntitlements();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePurchase = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to start checkout");
      }

      // Redirect to Stripe Checkout
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
        Get a Dream Interpretation
      </h1>

      <Card className="p-8">
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">&#127769;</div>
          <h2 className="text-2xl font-semibold text-gray-900">
            1 Interpretation Credit
          </h2>
          <p className="text-gray-600 mt-2">
            Receive a scholarly interpretation of your dream based on Islamic
            tradition
          </p>
        </div>

        <div className="border-t border-b border-gray-200 py-6 my-6">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Price</span>
            <span className="text-3xl font-bold text-gray-900">$4.99</span>
          </div>
        </div>

        <ul className="space-y-3 mb-8 text-gray-600">
          <li className="flex items-start gap-2">
            <span className="text-green-500 flex-shrink-0">&#10003;</span>
            <span>
              AI interpretation grounded in classical Islamic scholarship
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 flex-shrink-0">&#10003;</span>
            <span>Citations from Ibn Sirin, Al-Nabulsi, and other scholars</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 flex-shrink-0">&#10003;</span>
            <span>Tailored to your school of thought</span>
          </li>
        </ul>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-red-500 text-sm mt-2 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <Button
          variant="primary"
          className="w-full"
          onClick={handlePurchase}
          isLoading={isLoading}
        >
          {isLoading ? "Starting checkout..." : "Purchase - $4.99"}
        </Button>

        {entitlements && entitlements.interpretation_credits > 0 && (
          <p className="text-center text-sm text-gray-500 mt-4">
            You have {entitlements.interpretation_credits} credit(s) remaining
          </p>
        )}
      </Card>
    </div>
  );
}
