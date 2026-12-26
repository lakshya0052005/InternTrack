import { useEffect, useState } from 'react';
import { APPLICATION_STATUSES } from '../utils/constants';
import { toInputDate } from '../utils/dateUtils';
import { validateApplicationForm } from '../utils/validation';
import { getErrorMessage, getFieldErrors } from '../api/axios';
import AlertBanner from './AlertBanner';

const EMPTY_FORM = {
  company: '',
  role: '',
  jobLink: '',
  location: '',
  status: 'Saved',
  appliedDate: '',
  deadline: '',
  followUpDate: '',
  notes: '',
};

function ApplicationModal({ isOpen, initialApplication, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = Boolean(initialApplication);

  useEffect(() => {
    if (!isOpen) return;

    if (initialApplication) {
      setForm({
        company: initialApplication.company || '',
        role: initialApplication.role || '',
        jobLink: initialApplication.jobLink || '',
        location: initialApplication.location || '',
        status: initialApplication.status || 'Saved',
        appliedDate: toInputDate(initialApplication.appliedDate),
        deadline: toInputDate(initialApplication.deadline),
        followUpDate: toInputDate(initialApplication.followUpDate),
        notes: initialApplication.notes || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
    setSubmitError('');
  }, [isOpen, initialApplication]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const validationErrors = validateApplicationForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave(form, initialApplication?._id);
      onClose();
    } catch (err) {
      const serverFieldErrors = getFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setErrors(serverFieldErrors);
      }
      setSubmitError(getErrorMessage(err, 'Could not save application'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="modal-title">{isEditMode ? 'Edit Application' : 'Add Internship Application'}</h2>
          <button type="button" className="alert-close" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="modal-form">
          <AlertBanner type="error" message={submitError} onDismiss={() => setSubmitError('')} />

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="company">Company *</label>
              <input
                id="company"
                name="company"
                className={`input ${errors.company ? 'input-error' : ''}`}
                value={form.company}
                onChange={handleChange}
                placeholder="e.g. Stripe"
                required
              />
              {errors.company && <span className="error-text">{errors.company}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="role">Role *</label>
              <input
                id="role"
                name="role"
                className={`input ${errors.role ? 'input-error' : ''}`}
                value={form.role}
                onChange={handleChange}
                placeholder="e.g. Software Developer Intern"
                required
              />
              {errors.role && <span className="error-text">{errors.role}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                className="select"
                value={form.status}
                onChange={handleChange}
              >
                {APPLICATION_STATUSES.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
              {errors.status && <span className="error-text">{errors.status}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                className={`input ${errors.location ? 'input-error' : ''}`}
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Bengaluru / Remote"
              />
              {errors.location && <span className="error-text">{errors.location}</span>}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="jobLink">Job Posting URL</label>
            <input
              id="jobLink"
              name="jobLink"
              type="url"
              className={`input ${errors.jobLink ? 'input-error' : ''}`}
              value={form.jobLink}
              onChange={handleChange}
              placeholder="https://company.com/careers/intern"
            />
            {errors.jobLink && <span className="error-text">{errors.jobLink}</span>}
          </div>

          <div className="form-row form-row-3">
            <div className="form-field">
              <label htmlFor="appliedDate">Applied Date</label>
              <input
                id="appliedDate"
                name="appliedDate"
                type="date"
                className="input"
                value={form.appliedDate}
                onChange={handleChange}
              />
            </div>

            <div className="form-field">
              <label htmlFor="deadline">Deadline</label>
              <input
                id="deadline"
                name="deadline"
                type="date"
                className="input"
                value={form.deadline}
                onChange={handleChange}
              />
            </div>

            <div className="form-field">
              <label htmlFor="followUpDate">Follow-up Date</label>
              <input
                id="followUpDate"
                name="followUpDate"
                type="date"
                className="input"
                value={form.followUpDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              className={`textarea ${errors.notes ? 'input-error' : ''}`}
              value={form.notes}
              onChange={handleChange}
              placeholder="Referral details, assessment links, recruiter email..."
            />
            {errors.notes && <span className="error-text">{errors.notes}</span>}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : isEditMode
                ? 'Save Changes'
                : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ApplicationModal;
