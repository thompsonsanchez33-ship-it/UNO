import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ApplicationStatus } from '../types';

interface StatusIndicatorProps {
  status: ApplicationStatus;
  compact?: boolean;
}

export function StatusIndicator({ status, compact = false }: StatusIndicatorProps) {
  if (status === 'Accepted') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold text-[#0F7A4D] whitespace-nowrap shrink-0 ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        <CheckCircle2 className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
        Accepted
      </span>
    );
  }
  if (status === 'Declined') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold text-[#B91C1C] whitespace-nowrap shrink-0 ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        <XCircle className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
        Declined
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold text-[#B45309] whitespace-nowrap shrink-0 ${
        compact ? 'text-xs' : 'text-sm'
      }`}
    >
      <Clock className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      Processing
    </span>
  );
}
