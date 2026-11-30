export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type ComplaintStatus =
  | 'SUBMITTED'
  | 'ASSIGNED'
  | 'ACKNOWLEDGED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export const STATUS_FLOW: ComplaintStatus[] = [
  'SUBMITTED',
  'ASSIGNED',
  'ACKNOWLEDGED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; color: string; icon: string }
> = {
  SUBMITTED: { label: 'Submitted', color: 'var(--status-submitted)', icon: 'inbox' },
  ASSIGNED: { label: 'Assigned', color: 'var(--status-assigned)', icon: 'user-check' },
  ACKNOWLEDGED: { label: 'Acknowledged', color: 'var(--status-acknowledged)', icon: 'badge-check' },
  IN_PROGRESS: { label: 'In progress', color: 'var(--status-in-progress)', icon: 'loader' },
  RESOLVED: { label: 'Resolved', color: 'var(--status-resolved)', icon: 'circle-check' },
  CLOSED: { label: 'Closed', color: 'var(--status-closed)', icon: 'lock' },
};

export const PRIORITY_META: Record<Priority, { label: string; color: string }> = {
  LOW: { label: 'Low', color: 'var(--priority-low)' },
  MEDIUM: { label: 'Medium', color: 'var(--priority-medium)' },
  HIGH: { label: 'High', color: 'var(--priority-high)' },
  URGENT: { label: 'Urgent', color: 'var(--priority-urgent)' },
};

