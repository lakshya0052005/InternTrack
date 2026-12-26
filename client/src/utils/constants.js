export const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

export const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest Added', sortBy: 'createdAt', order: 'desc' },
  { value: 'appliedDate:desc', label: 'Applied Date (Newest)', sortBy: 'appliedDate', order: 'desc' },
  { value: 'appliedDate:asc', label: 'Applied Date (Oldest)', sortBy: 'appliedDate', order: 'asc' },
  { value: 'deadline:asc', label: 'Deadline (Soonest)', sortBy: 'deadline', order: 'asc' },
  { value: 'deadline:desc', label: 'Deadline (Latest)', sortBy: 'deadline', order: 'desc' },
  { value: 'followUpDate:asc', label: 'Follow-up (Soonest)', sortBy: 'followUpDate', order: 'asc' },
];

export const STATUS_CLASS_MAP = {
  Saved: 'badge-saved',
  Applied: 'badge-applied',
  Assessment: 'badge-assessment',
  Interview: 'badge-interview',
  Offer: 'badge-offer',
  Rejected: 'badge-rejected',
};
