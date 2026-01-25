"use client";

import { useState } from "react";
import {
  useReferralCode,
  useReferralHistory,
  getReferralLink,
} from "@islamic-dream/api-client";
import { Card, Button } from "@islamic-dream/ui";

export default function ReferralsPage() {
  const { data: referralData, isLoading: codeLoading } = useReferralCode();
  const { data: referralHistory, isLoading: historyLoading } = useReferralHistory();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!referralData) return;
    const link = getReferralLink(referralData.code);
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!referralData) return;
    const link = getReferralLink(referralData.code);

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Islamic Dream Interpretation",
          text: `Join me on Islamic Dream Interpretation! Use my code ${referralData.code} to get a free interpretation.`,
          url: link,
        });
      } catch (error) {
        // User cancelled or share failed, fall back to copy
        handleCopy();
      }
    } else {
      // Fallback for browsers without Web Share API
      handleCopy();
    }
  };

  if (codeLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Invite Friends</h1>

      {/* Referral Code Card */}
      <Card padding="lg" className="bg-primary-50 mb-6">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-primary-800 mb-2">
            Your Referral Code
          </h2>
          <p className="text-primary-600 mb-4">
            Share your code and you both get a free interpretation!
          </p>

          {/* Code Display */}
          <div className="bg-white rounded-lg p-4 mb-4 inline-block">
            <span className="text-3xl font-mono font-bold text-primary-700 tracking-wider">
              {referralData?.code || "------"}
            </span>
          </div>

          {/* Referral Link */}
          <div className="bg-white rounded-lg p-3 mb-4">
            <p className="text-sm text-gray-500 mb-1">Your referral link:</p>
            <p className="text-primary-600 font-medium break-all">
              {referralData ? getReferralLink(referralData.code) : "Loading..."}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <Button variant="primary" onClick={handleShare}>
              Share
            </Button>
          </div>
        </div>
      </Card>

      {/* Stats Card */}
      {referralData && (referralData.total_referrals > 0 || referralData.successful_referrals > 0) && (
        <Card padding="lg" className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Your Referral Stats
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-3xl font-bold text-primary-600">
                {referralData.total_referrals}
              </p>
              <p className="text-sm text-gray-600">Total Referrals</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-3xl font-bold text-green-600">
                {referralData.successful_referrals}
              </p>
              <p className="text-sm text-gray-600">Completed</p>
            </div>
          </div>
        </Card>
      )}

      {/* Referral History */}
      {!historyLoading && referralHistory && referralHistory.length > 0 && (
        <Card padding="lg">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Referral History
          </h2>
          <div className="space-y-3">
            {referralHistory.map((referral) => (
              <div
                key={referral.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="text-sm text-gray-600">
                    {new Date(referral.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    referral.status === "completed"
                      ? "bg-green-100 text-green-700"
                      : referral.status === "expired"
                      ? "bg-gray-100 text-gray-600"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {referral.status === "completed"
                    ? "Completed"
                    : referral.status === "expired"
                    ? "Expired"
                    : "Pending"}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* How it works */}
      <Card padding="lg" className="mt-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          How It Works
        </h2>
        <ol className="space-y-3">
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-sm font-medium">
              1
            </span>
            <span className="text-gray-600">
              Share your unique referral code or link with friends
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-sm font-medium">
              2
            </span>
            <span className="text-gray-600">
              When they sign up using your code, they get a free interpretation
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-sm font-medium">
              3
            </span>
            <span className="text-gray-600">
              When they submit their first dream, you also get a free interpretation!
            </span>
          </li>
        </ol>
      </Card>
    </div>
  );
}
