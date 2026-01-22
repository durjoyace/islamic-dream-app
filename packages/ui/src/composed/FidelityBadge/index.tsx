import React from "react";
import { cn } from "../../utils";
import { Badge } from "../../primitives/Badge";
import type { FidelityLevel } from "@islamic-dream/types";

interface FidelityBadgeProps {
  fidelity: FidelityLevel;
  score?: number;
  showScore?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const fidelityConfig: Record<
  FidelityLevel,
  {
    label: string;
    description: string;
    variant: "success" | "info" | "warning" | "default";
    icon: string;
  }
> = {
  verified: {
    label: "Verified",
    description: "Direct quote from classical Islamic text",
    variant: "success",
    icon: "✓",
  },
  scholarly: {
    label: "Scholarly",
    description: "Established scholarly interpretation",
    variant: "info",
    icon: "📚",
  },
  interpreted: {
    label: "Interpreted",
    description: "AI-synthesized from multiple sources",
    variant: "warning",
    icon: "🔍",
  },
  speculative: {
    label: "Speculative",
    description: "Limited source material available",
    variant: "default",
    icon: "❓",
  },
};

export function FidelityBadge({
  fidelity,
  score,
  showScore = false,
  size = "md",
  className,
}: FidelityBadgeProps) {
  const config = fidelityConfig[fidelity];

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <Badge variant={config.variant} size={size}>
        <span className="mr-1">{config.icon}</span>
        {config.label}
        {showScore && score !== undefined && (
          <span className="ml-1 opacity-75">({score}%)</span>
        )}
      </Badge>
    </div>
  );
}

interface FidelityTooltipProps extends FidelityBadgeProps {
  children?: React.ReactNode;
}

export function FidelityBadgeWithTooltip({
  fidelity,
  score,
  showScore = true,
  size = "md",
  className,
}: FidelityTooltipProps) {
  const config = fidelityConfig[fidelity];

  return (
    <div className={cn("group relative inline-block", className)}>
      <FidelityBadge
        fidelity={fidelity}
        score={score}
        showScore={showScore}
        size={size}
      />
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-10">
        {config.description}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
      </div>
    </div>
  );
}
