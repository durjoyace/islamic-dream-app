"use client";

import type { ReactNode } from "react";
import { Button } from "../../primitives/Button";
import { cn } from "../../utils";

interface EmptyStateProps {
  icon?: ReactNode | string;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({
  icon = "📭",
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-12 px-4 text-center",
        className
      )}
    >
      {typeof icon === "string" ? (
        <div className="text-6xl mb-4">{icon}</div>
      ) : (
        <div className="mb-4">{icon}</div>
      )}
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      {description && (
        <p className="text-gray-600 max-w-sm mb-6">{description}</p>
      )}
      {(action || secondaryAction) && (
        <div className="flex gap-3">
          {secondaryAction && (
            <Button variant="outline" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          )}
          {action && (
            <Button variant="primary" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// Pre-built empty states for common scenarios
export function NoDreamsEmptyState({ onSubmit }: { onSubmit: () => void }) {
  return (
    <EmptyState
      icon="💭"
      title="No dreams yet"
      description="Submit your first dream to receive an Islamic interpretation based on classical sources."
      action={{
        label: "Submit a Dream",
        onClick: onSubmit,
      }}
    />
  );
}

export function NoResultsEmptyState({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState
      icon="🔍"
      title="No results found"
      description="We couldn't find any matches. Try adjusting your search or filters."
      action={{
        label: "Clear Filters",
        onClick: onClear,
      }}
    />
  );
}

export function NoReviewsEmptyState() {
  return (
    <EmptyState
      icon="✨"
      title="Queue is empty"
      description="Great job! There are no dreams waiting for review at this time."
    />
  );
}

export function ErrorEmptyState({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      icon="😔"
      title="Failed to load"
      description="Something went wrong while loading the data. Please try again."
      action={{
        label: "Try Again",
        onClick: onRetry,
      }}
    />
  );
}

export function OfflineEmptyState() {
  return (
    <EmptyState
      icon="📡"
      title="You're offline"
      description="Please check your internet connection and try again."
      action={{
        label: "Refresh",
        onClick: () => window.location.reload(),
      }}
    />
  );
}
