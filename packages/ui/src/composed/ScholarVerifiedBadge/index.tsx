import React from "react";
import { cn } from "../../utils";
import { Badge } from "../../primitives/Badge";

export interface ScholarVerifiedBadgeProps {
  status: "approved" | "revised" | "rejected";
  scholarName?: string;
  showLabel?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const statusConfig: Record<
  ScholarVerifiedBadgeProps["status"],
  {
    label: string;
    description: string;
    variant: "success" | "warning";
    icon: string;
  }
> = {
  approved: {
    label: "Scholar Verified",
    description: "This interpretation has been verified by a qualified Islamic scholar",
    variant: "success",
    icon: "\u2713", // Unicode checkmark
  },
  revised: {
    label: "Scholar Revised",
    description: "A scholar has reviewed and improved this interpretation",
    variant: "success",
    icon: "\u2713", // Unicode checkmark
  },
  rejected: {
    label: "Needs Revision",
    description: "A scholar has noted concerns with this interpretation",
    variant: "warning",
    icon: "!",
  },
};

export function ScholarVerifiedBadge({
  status,
  scholarName,
  showLabel = true,
  size = "md",
  className,
}: ScholarVerifiedBadgeProps) {
  const config = statusConfig[status];

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <Badge variant={config.variant} size={size}>
        <span className="mr-1">{config.icon}</span>
        {showLabel && <span>{config.label}</span>}
        {scholarName && (
          <span className="ml-1 text-xs opacity-75">by {scholarName}</span>
        )}
      </Badge>
    </div>
  );
}

export interface ScholarVerifiedBadgeWithTooltipProps extends ScholarVerifiedBadgeProps {
  children?: React.ReactNode;
}

export function ScholarVerifiedBadgeWithTooltip({
  status,
  scholarName,
  showLabel = true,
  size = "md",
  className,
}: ScholarVerifiedBadgeWithTooltipProps) {
  const config = statusConfig[status];

  return (
    <div className={cn("group relative inline-block", className)}>
      <ScholarVerifiedBadge
        status={status}
        scholarName={scholarName}
        showLabel={showLabel}
        size={size}
      />
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-10">
        {config.description}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
      </div>
    </div>
  );
}
