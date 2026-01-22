"use client";

import { useAdminStats } from "@islamic-dream/api-client";
import { Card, Spinner } from "@islamic-dream/ui";
import Link from "next/link";

export default function AdminOverviewPage() {
  const { data: stats, isLoading } = useAdminStats();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Users",
      value: stats?.users || 0,
      icon: "👥",
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Dream Symbols",
      value: stats?.symbols || 0,
      icon: "🔮",
      color: "bg-purple-50 text-purple-700",
    },
    {
      label: "Interpretations",
      value: stats?.interpretations || 0,
      icon: "📝",
      color: "bg-green-50 text-green-700",
    },
    {
      label: "Dream Submissions",
      value: stats?.dreams || 0,
      icon: "💭",
      color: "bg-yellow-50 text-yellow-700",
    },
    {
      label: "Pending Reviews",
      value: stats?.pendingReviews || 0,
      icon: "⏳",
      color: "bg-red-50 text-red-700",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Admin Overview
      </h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {statCards.map((stat) => (
          <Card key={stat.label} padding="md">
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl ${stat.color}`}
              >
                {stat.icon}
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {stat.value.toLocaleString()}
                </div>
                <div className="text-sm text-gray-500">{stat.label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        Quick Actions
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/admin/corpus">
          <Card
            padding="md"
            className="hover:shadow-md transition-shadow cursor-pointer text-center"
          >
            <div className="text-3xl mb-2">📚</div>
            <div className="font-medium text-gray-900">Manage Sources</div>
            <div className="text-sm text-gray-500">Add books & texts</div>
          </Card>
        </Link>
        <Link href="/admin/symbols">
          <Card
            padding="md"
            className="hover:shadow-md transition-shadow cursor-pointer text-center"
          >
            <div className="text-3xl mb-2">🔮</div>
            <div className="font-medium text-gray-900">Manage Symbols</div>
            <div className="text-sm text-gray-500">Add dream symbols</div>
          </Card>
        </Link>
        <Link href="/admin/interpretations">
          <Card
            padding="md"
            className="hover:shadow-md transition-shadow cursor-pointer text-center"
          >
            <div className="text-3xl mb-2">📝</div>
            <div className="font-medium text-gray-900">
              Add Interpretations
            </div>
            <div className="text-sm text-gray-500">Link symbols to sources</div>
          </Card>
        </Link>
        <Link href="/scholar/queue">
          <Card
            padding="md"
            className="hover:shadow-md transition-shadow cursor-pointer text-center"
          >
            <div className="text-3xl mb-2">⏳</div>
            <div className="font-medium text-gray-900">Review Queue</div>
            <div className="text-sm text-gray-500">
              {stats?.pendingReviews || 0} pending
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
}
