import { useState } from 'react';
import { APPLICATION_STATUSES } from '../utils/constants';
import { formatDate } from '../utils/dateUtils';
import StatusBadge from './StatusBadge';

function ApplicationCard({ application, onStatusChange, onEdit, onDelete }) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleQuickStatus = async (e) => {
    const nextStatus = e.target.value;
    if (nextStatus === application.status) return;
    setIsUpdatingStatus(true);
    try {
      await onStatusChange(application._id, nextStatus);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(application._id);
    } finally {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  };

  return (
    <article className="panel app-card">
      <div className="app-card-top">
        <div>
          <div className="app-title-row">
            <h3 className="app-company">{application.company}</h3>
            <StatusBadge status={application.status} />
          </div>
          <p className="app-role">{application.role}</p>
          <div className="app-meta">
            {application.location && <span>{application.location}</span>}
            {application.jobLink && (
              <a
                href={application.jobLink}
                target="_blank"
                rel="noopener noreferrer"
                className="job-link"
              >
                Job Posting &#8599;
              </a>
            )}
          </div>
        </div>

        <div className="app-status-control">
          <label htmlFor={`status-${application._id}`} className="field-mini-label">
            Stage
          </label>
          <select
            id={`status-${application._id}`}
            className="select select-sm"
            value={application.status}
            disabled={isUpdatingStatus}
            onChange={handleQuickStatus}
          >
            {APPLICATION_STATUSES.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="app-dates">
        <div>
          <span className="date-label">Applied:</span>{' '}
          <span>{formatDate(application.appliedDate)}</span>
        </div>
        <div>
          <span className="date-label">Deadline:</span>{' '}
          <span>{formatDate(application.deadline)}</span>
        </div>
        <div>
          <span className="date-label">Follow-up:</span>{' '}
          <span>{formatDate(application.followUpDate)}</span>
        </div>
      </div>

      {application.notes && <p className="app-notes">{application.notes}</p>}

      <div className="app-card-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onEdit(application)}
        >
          View / Edit
        </button>

        {isConfirmingDelete ? (
          <div className="delete-confirm">
            <span className="confirm-text">Delete?</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={isDeleting}
              onClick={() => setIsConfirmingDelete(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
}

export default ApplicationCard;
