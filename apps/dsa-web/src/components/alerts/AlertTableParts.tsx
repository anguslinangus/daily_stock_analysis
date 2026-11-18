import type React from 'react';
import { cn } from '../../utils/cn';
import { formatDateTime } from '../../utils/format';

import { MissingValue } from '../common/TableText';

export { MissingValue, Subline as AlertSubline } from '../common/TableText';

/** A tabular mono figure; null, empty, and non-finite numbers render as a muted —. */
export const AlertFigure: React.FC<{ value?: string | number | null; suffix?: string; className?: string }> = ({
  value,
  suffix = '',
  className,
}) => {
  if (value === null || value === undefined || value === '' || (typeof value === 'number' && !Number.isFinite(value))) {
    return <MissingValue />;
  }
  return (
    <span className={cn('whitespace-nowrap font-mono', className)} data-figure="">
      {`${value}${suffix}`}
    </span>
  );
};

/** A date-time as a tabular mono figure; missing renders as a muted —. */
export const AlertTime: React.FC<{ value?: string | null; className?: string }> = ({ value, className }) => (
  <AlertFigure value={value ? formatDateTime(value) : null} className={className} />
);
