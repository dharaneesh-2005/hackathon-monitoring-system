'use client';

interface AIFlagIndicatorProps {
  flagged: boolean;
}

export function AIFlagIndicator({ flagged }: AIFlagIndicatorProps) {
  if (!flagged) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        ✓ Clean
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 animate-pulse">
      ⚠ AI Building
    </span>
  );
}
