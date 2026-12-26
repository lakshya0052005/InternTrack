const mongoose = require('mongoose');
const {
  Application,
  APPLICATION_STATUSES,
  CLOSED_STATUSES,
} = require('../models/Application');
const { AppError } = require('../middleware/errorMiddleware');

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseOptionalDate(value) {
  if (value === undefined) return undefined;
  if (value === null || String(value).trim() === '') return null;
  return new Date(String(value).trim());
}

function pickApplicationFields(body) {
  const payload = {};

  if (body.company !== undefined) payload.company = body.company.trim();
  if (body.role !== undefined) payload.role = body.role.trim();
  if (body.jobLink !== undefined) {
    payload.jobLink = body.jobLink === null ? '' : body.jobLink.trim();
  }
  if (body.location !== undefined) {
    payload.location = body.location === null ? '' : body.location.trim();
  }
  if (body.status !== undefined) payload.status = body.status;
  if (body.appliedDate !== undefined) {
    payload.appliedDate = parseOptionalDate(body.appliedDate);
  }
  if (body.deadline !== undefined) {
    payload.deadline = parseOptionalDate(body.deadline);
  }
  if (body.followUpDate !== undefined) {
    payload.followUpDate = parseOptionalDate(body.followUpDate);
  }
  if (body.notes !== undefined) {
    payload.notes = body.notes === null ? '' : body.notes.trim();
  }

  return payload;
}

// Verify record exists and belongs to the authenticated user
async function findOwnedApplication(applicationId, userId) {
  const application = await Application.findById(applicationId);

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  if (application.user.toString() !== userId) {
    throw new AppError('You do not have permission to access this application', 403);
  }

  return application;
}

async function createApplication(req, res, next) {
  try {
    const fields = pickApplicationFields(req.body);
    const application = await Application.create({
      ...fields,
      user: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: 'Application created successfully',
      data: { application },
    });
  } catch (err) {
    return next(err);
  }
}

async function listApplications(req, res, next) {
  try {
    const {
      search = '',
      status = '',
      sortBy = 'createdAt',
      order = 'desc',
      page = '1',
      limit = '10',
    } = req.query;

    const filter = { user: req.user.id };

    if (status && status !== 'All') {
      filter.status = status;
    }

    const trimmedSearch = search.trim();
    if (trimmedSearch) {
      const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
      filter.$or = [{ company: regex }, { role: regex }];
    }

    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;

    const sortField = sortBy || 'createdAt';
    const sortDirection = order === 'asc' ? 1 : -1;
    const sortOptions =
      sortField === 'createdAt'
        ? { createdAt: sortDirection }
        : { [sortField]: sortDirection, createdAt: -1 };

    const [applications, total] = await Promise.all([
      Application.find(filter).sort(sortOptions).skip(skip).limit(limitNum),
      Application.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limitNum));

    return res.status(200).json({
      success: true,
      data: {
        applications,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getApplicationById(req, res, next) {
  try {
    const application = await findOwnedApplication(req.params.id, req.user.id);

    return res.status(200).json({
      success: true,
      data: { application },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateApplication(req, res, next) {
  try {
    const application = await findOwnedApplication(req.params.id, req.user.id);
    const updates = pickApplicationFields(req.body);

    Object.assign(application, updates);
    await application.save();

    return res.status(200).json({
      success: true,
      message: 'Application updated successfully',
      data: { application },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteApplication(req, res, next) {
  try {
    const application = await findOwnedApplication(req.params.id, req.user.id);
    await application.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Application deleted successfully',
      data: { id: req.params.id },
    });
  } catch (err) {
    return next(err);
  }
}

async function getApplicationStats(req, res, next) {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);

    // Compare date-only fields against UTC start of today so "due today" is not marked overdue
    const now = new Date();
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const endOfSevenDays = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 7, 23, 59, 59, 999)
    );

    const [groupedCounts, upcomingDeadlines, overdueFollowUps] = await Promise.all([
      Application.aggregate([
        { $match: { user: userObjectId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.find({
        user: req.user.id,
        status: { $nin: CLOSED_STATUSES },
        deadline: { $gte: startOfToday, $lte: endOfSevenDays },
      })
        .sort({ deadline: 1 })
        .select('company role status deadline location jobLink'),
      Application.find({
        user: req.user.id,
        status: { $nin: CLOSED_STATUSES },
        followUpDate: { $lt: startOfToday, $ne: null },
      })
        .sort({ followUpDate: 1 })
        .select('company role status followUpDate location jobLink'),
    ]);

    const countsByStatus = {};
    for (const status of APPLICATION_STATUSES) {
      countsByStatus[status] = 0;
    }

    let total = 0;
    for (const row of groupedCounts) {
      if (countsByStatus[row._id] !== undefined) {
        countsByStatus[row._id] = row.count;
      }
      total += row.count;
    }

    return res.status(200).json({
      success: true,
      data: {
        total,
        countsByStatus,
        upcomingDeadlines,
        overdueFollowUps,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  deleteApplication,
  getApplicationStats,
};
