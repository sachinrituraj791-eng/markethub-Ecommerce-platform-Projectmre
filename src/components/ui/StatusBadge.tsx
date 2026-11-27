import React from 'react';
import { getOrderStatusConfig, OrderStatusConfig } from '../../utils/orderStatusBadge';

export interface StatusBadgeProps {
  status: string | null | undefined;
  variant?: 'subtle' | 'solid' | 'outline';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  showDot?: boolean;
  pulse?: boolean;
  label?: string;
  className?: string;
}

const SIZE_STYLES = {
  xs: {
    container: 'px-2 py-0.5 text-[10px] gap-1',
    icon: 'w-2.5 h-2.5',
    dot: 'w-1 h-1',
  },
  sm: {
    container: 'px-2.5 py-0.5 text-[11px] gap-1.5',
    icon: 'w-3 h-3',
    dot: 'w-1.5 h-1.5',
  },
  md: {
    container: 'px-3 py-1 text-xs gap-1.5',
    icon: 'w-3.5 h-3.5',
    dot: 'w-2 h-2',
  },
  lg: {
    container: 'px-3.5 py-1.5 text-sm gap-2',
    icon: 'w-4 h-4',
    dot: 'w-2.5 h-2.5',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  variant = 'subtle',
  size = 'sm',
  showIcon = true,
  showDot = false,
  pulse,
  label,
  className = '',
}) => {
  const config: OrderStatusConfig = getOrderStatusConfig(status);
  const Icon = config.icon;
  const sizeStyle = SIZE_STYLES[size];

  let variantStyle = config.badgeSubtle;
  if (variant === 'solid') {
    variantStyle = config.badgeSolid;
  } else if (variant === 'outline') {
    variantStyle = config.badgeOutline;
  }

  const shouldPulse = pulse !== undefined ? pulse : config.pulseDot;
  const displayLabel = label || config.label;

  return (
    <span
      role="status"
      aria-label={`Order status: ${displayLabel}`}
      className={`inline-flex items-center font-bold tracking-wide rounded-full border transition-all duration-150 select-none ${sizeStyle.container} ${variantStyle} ${className}`}
    >
      {/* Optional Status Indicator Dot */}
      {showDot && (
        <span className="relative flex shrink-0">
          {shouldPulse && (
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${config.dotColor}`}
            />
          )}
          <span className={`relative inline-flex rounded-full ${sizeStyle.dot} ${config.dotColor}`} />
        </span>
      )}

      {/* Status Icon */}
      {showIcon && <Icon className={`${sizeStyle.icon} shrink-0`} aria-hidden="true" />}

      {/* Status Label */}
      <span className="leading-none">{displayLabel}</span>
    </span>
  );
};
