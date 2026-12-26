import { APPLICATION_STATUSES } from './constants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {};

  if (!name || name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (name.trim().length > 60) {
    errors.name = 'Name must be at most 60 characters';
  }

  if (!email || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please enter a valid email address';
  }

  if (!password || password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  } else if (password.length > 128) {
    errors.password = 'Password must be at most 128 characters';
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

export function validateLoginForm({ email, password }) {
  const errors = {};

  if (!email || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please enter a valid email address';
  }

  if (!password) {
    errors.password = 'Password is required';
  }

  return errors;
}

export function validateApplicationForm(values) {
  const errors = {};

  if (!values.company || !values.company.trim()) {
    errors.company = 'Company name is required';
  } else if (values.company.trim().length > 100) {
    errors.company = 'Company name must be at most 100 characters';
  }

  if (!values.role || !values.role.trim()) {
    errors.role = 'Role title is required';
  } else if (values.role.trim().length > 100) {
    errors.role = 'Role title must be at most 100 characters';
  }

  if (values.jobLink && values.jobLink.trim()) {
    if (values.jobLink.trim().length > 500) {
      errors.jobLink = 'Job link must be at most 500 characters';
    } else if (!isValidHttpUrl(values.jobLink.trim())) {
      errors.jobLink = 'Job link must start with http:// or https://';
    }
  }

  if (values.location && values.location.trim().length > 100) {
    errors.location = 'Location must be at most 100 characters';
  }

  if (values.status && !APPLICATION_STATUSES.includes(values.status)) {
    errors.status = 'Invalid status selected';
  }

  if (values.notes && values.notes.trim().length > 2000) {
    errors.notes = 'Notes must be at most 2000 characters';
  }

  return errors;
}
