"use client";

import { Card, Button } from "@islamic-dream/ui";
import {
  usePurchases,
  formatPurchaseAmount,
  getProductDisplayName,
  getStoreDisplayName,
} from "@islamic-dream/api-client";
import Link from "next/link";

export default function PurchasesPage() {
  const { data: purchases, isLoading, error } = usePurchases();

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Purchase History
        </h1>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Purchase History
        </h1>
        <Card className="p-6 bg-red-50 border border-red-200">
          <p className="text-red-700">
            Failed to load purchase history. Please try again.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Purchase History</h1>

      {purchases && purchases.length === 0 ? (
        <Card className="p-8 text-center">
          <div className="text-5xl mb-4">
            <span role="img" aria-label="receipt">
              &#128203;
            </span>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            No purchases yet
          </h2>
          <p className="text-gray-600 mb-6">
            Your purchase history will appear here after you buy interpretation
            credits.
          </p>
          <Link href="/purchase">
            <Button variant="primary">Get Interpretation Credit</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {purchases?.map((purchase) => (
            <Card key={purchase.id} className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {getProductDisplayName(purchase.product_type)}
                    {purchase.quantity > 1 && ` x${purchase.quantity}`}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(purchase.created_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <p className="text-sm text-gray-500">
                    via {getStoreDisplayName(purchase.store)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gray-900">
                    {formatPurchaseAmount(purchase.amount, purchase.currency)}
                  </p>
                  <span
                    className={`inline-block px-2 py-1 text-xs rounded-full mt-1 ${
                      purchase.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : purchase.status === "refunded"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {purchase.status}
                  </span>
                </div>
              </div>

              {purchase.receipt_url && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <a
                    href={purchase.receipt_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary-600 hover:text-primary-700 inline-flex items-center gap-1"
                  >
                    View Receipt
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
