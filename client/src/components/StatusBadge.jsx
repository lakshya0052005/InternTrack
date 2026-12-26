import { STATUS_CLASS_MAP } from '../utils/constants';

function StatusBadge({ status }) {
  const variantClass = STATUS_CLASS_MAP[status] || 'badge-saved';
  return <span className={`badge ${variantClass}`}>{status}</span>;
}

export default StatusBadge;
