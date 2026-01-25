"use client";

import { cn } from "../../utils";
import { Card } from "../../primitives/Card";
import { Button } from "../../primitives/Button";
import { Spinner } from "../../primitives/Spinner";

export interface StreakDisplayProps {
  currentStreak: number;
  longestStreak: number;
  freezesAvailable: number;
  streakAtRisk: boolean;
  isLoading?: boolean;
  isProtecting?: boolean;
  onProtectStreak?: () => void;
  className?: string;
}

/**
 * StreakDisplay component shows user's dream streak statistics
 * with optional streak protection (freeze) functionality.
 */
export function StreakDisplay({
  currentStreak,
  longestStreak,
  freezesAvailable,
  streakAtRisk,
  isLoading = false,
  isProtecting = false,
  onProtectStreak,
  className,
}: StreakDisplayProps) {
  if (isLoading) {
    return (
      <Card
        padding="md"
        className={cn("flex items-center justify-center h-24", className)}
      >
        <Spinner size="md" />
      </Card>
    );
  }

  return (
    <Card
      padding="md"
      className={cn(
        "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {/* Fire icon using Unicode */}
          <div className="text-4xl" role="img" aria-label="fire">
            {"\u{1F525}"}
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-amber-700">
                {currentStreak}
              </span>
              <span className="text-amber-600 font-medium">
                day{currentStreak !== 1 ? "s" : ""} streak
              </span>
            </div>
            <div className="text-sm text-amber-500 mt-1">
              Best: {longestStreak} day{longestStreak !== 1 ? "s" : ""}
            </div>
          </div>
        </div>

        {/* Freeze indicator */}
        {freezesAvailable > 0 && (
          <div
            className="flex items-center gap-1 text-sm text-blue-600 bg-blue-50 px-2 py-1 rounded-full"
            title="Streak freezes available"
          >
            <span role="img" aria-label="snowflake">
              {"\u{2744}"}
            </span>
            <span>{freezesAvailable}</span>
          </div>
        )}
      </div>

      {/* Streak at risk warning */}
      {streakAtRisk && currentStreak > 0 && (
        <div className="mt-3 pt-3 border-t border-amber-200">
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm text-amber-700">
              <span className="font-medium">Streak at risk!</span>
              <span className="text-amber-600 ml-1">
                Log a dream today to maintain it.
              </span>
            </div>

            {freezesAvailable > 0 && onProtectStreak && (
              <Button
                variant="primary"
                size="sm"
                onClick={onProtectStreak}
                disabled={isProtecting}
                className="bg-amber-500 hover:bg-amber-600 text-white whitespace-nowrap"
              >
                {isProtecting ? (
                  <span className="flex items-center gap-2">
                    <Spinner size="sm" />
                    Protecting...
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <span>{"\u{2744}"}</span>
                    Use Freeze
                  </span>
                )}
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

/**
 * Connected StreakDisplay component that fetches its own data.
 * Use this in pages that don't need to manage streak state themselves.
 */
export interface ConnectedStreakDisplayProps {
  className?: string;
}

// Note: ConnectedStreakDisplay is exported separately and should be used
// with useStreaks hook from @islamic-dream/api-client in the consuming app
// Example usage in a page:
//
// import { useStreaks, useProtectStreak } from "@islamic-dream/api-client";
// import { StreakDisplay } from "@islamic-dream/ui";
//
// function MyPage() {
//   const { data: streaks, isLoading } = useStreaks();
//   const protectStreak = useProtectStreak();
//
//   return (
//     <StreakDisplay
//       currentStreak={streaks?.current_streak ?? 0}
//       longestStreak={streaks?.longest_streak ?? 0}
//       freezesAvailable={streaks?.streak_freezes_available ?? 0}
//       streakAtRisk={streaks?.streak_at_risk ?? false}
//       isLoading={isLoading}
//       isProtecting={protectStreak.isPending}
//       onProtectStreak={() => protectStreak.mutate()}
//     />
//   );
// }
