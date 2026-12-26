const mongoose = require('mongoose');
const { APPLICATION_STATUSES } = require('../models/Application');

const ALLOWED_SORT_FIELDS = ['createdAt', 'appliedDate', 'deadline', 'followUpDate'];
const ALLOWED_SORT_ORDERS = ['asc', 'desc'];

function isValidUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidDateInput(value) {
  if (value === null || value === '') {
    return true;
  }
  if (typeof value !== 'string') {
    return false;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }

  // Strict check for YYYY-MM-DD so invalid dates like 2026-02-31 are rejected
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  }

  const timestamp = Date.parse(trimmed);
  return !Number.isNaN(timestamp);
}

function validateOptionalFields(body, errors) {
  if (body.jobLink !== undefined && body.jobLink !== null) {
    if (typeof body.jobLink !== 'string') {
      errors.jobLink = 'Job link must be a text URL';
    } else if (body.jobLink.trim().length > 500) {
      errors.jobLink = 'Job link must be at most 500 characters';
    } else if (body.jobLink.trim() !== '' && !isValidUrl(body.jobLink.trim())) {
      errors.jobLink = 'Job link must be a valid http or https URL';
    }
  }

  if (body.location !== undefined && body.location !== null) {
    if (typeof body.location !== 'string') {
      errors.location = 'Location must be text';
    } else if (body.location.trim().length > 100) {
      errors.location = 'Location must be at most 100 characters';
    }
  }

  if (body.status !== undefined) {
    if (!APPLICATION_STATUSES.includes(body.status)) {
      errors.status = `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`;
    }
  }

  for (const field of ['appliedDate', 'deadline', 'followUpDate']) {
    if (body[field] !== undefined && !isValidDateInput(body[field])) {
      errors[field] = 'Please provide a valid date';
    }
  }

  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== 'string') {
      errors.notes = 'Notes must be text';
    } else if (body.notes.trim().length > 2000) {
      errors.notes = 'Notes must be at most 2000 characters';
    }
  }
}

function validateCreateApplication(req) {
  const errors = {};
  const body = req.body || {};

  if (typeof body.company !== 'string' || body.company.trim().length === 0) {
    errors.company = 'Company name is required';
  } else if (body.company.trim().length > 100) {
    errors.company = 'Company name must be at most 100 characters';
  }

  if (typeof body.role !== 'string' || body.role.trim().length === 0) {
    errors.role = 'Role title is required';
  } else if (body.role.trim().length > 100) {
    errors.role = 'Role title must be at most 100 characters';
  }

  validateOptionalFields(body, errors);
  return errors;
}

function validateUpdateApplication(req) {
  const errors = {};
  const body = req.body || {};
  const updatableKeys = [
    'company',
    'role',
    'jobLink',
    'location',
    'status',
    'appliedDate',
    'deadline',
    'followUpDate',
    'notes',
  ];

  const hasAtLeastOneField = updatableKeys.some((key) => body[key] !== undefined);
  if (!hasAtLeastOneField) {
    errors.body = 'Provide at least one field to update';
    return errors;
  }

  if (body.company !== undefined) {
    if (typeof body.company !== 'string' || body.company.trim().length === 0) {
      errors.company = 'Company name cannot be empty';
    } else if (body.company.trim().length > 100) {
      errors.company = 'Company name must be at most 100 characters';
    }
  }

  if (body.role !== undefined) {
    if (typeof body.role !== 'string' || body.role.trim().length === 0) {
      errors.role = 'Role title cannot be empty';
    } else if (body.role.trim().length > 100) {
      errors.role = 'Role title must be at most 100 characters';
    }
  }

  validateOptionalFields(body, errors);
  return errors;
}

function validateListApplicationsQuery(req) {
  const errors = {};
  const { status, sortBy, order, page, limit } = req.query || {};

  if (status !== undefined && status !== '' && status !== 'All') {
    if (!APPLICATION_STATUSES.includes(status)) {
      errors.status = `Status filter must be one of: ${APPLICATION_STATUSES.join(', ')}`;
    }
  }

  if (sortBy !== undefined && sortBy !== '' && !ALLOWED_SORT_FIELDS.includes(sortBy)) {
    errors.sortBy = `sortBy must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`;
  }

  if (order !== undefined && order !== '' && !ALLOWED_SORT_ORDERS.includes(order)) {
    errors.order = 'order must be asc or desc';
  }

  if (page !== undefined && page !== '') {
    const pageNum = Number(page);
    if (!Number.isInteger(pageNum) || pageNum < 1) {
      errors.page = 'page must be a positive integer';
    }
  }

  if (limit !== undefined && limit !== '') {
    const limitNum = Number(limit);
    if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 50) {
      errors.limit = 'limit must be an integer between 1 and 50';
    }
  }

  return errors;
}

function validateObjectIdParam(req) {
  const errors = {};
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    errors.id = 'Invalid application ID';
  }
  return errors;
}

module.exports = {
  ALLOWED_SORT_FIELDS,
  validateCreateApplication,
  validateUpdateApplication,
  validateListApplicationsQuery,
  validateObjectIdParam,
};
