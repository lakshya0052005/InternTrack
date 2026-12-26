const request = require('supertest');
const app = require('../app');

function utcDateOffset(daysOffset) {
  const now = new Date();
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset)
  );
  return date.toISOString().slice(0, 10);
}

async function createUser(name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
  });
  return {
    token: res.body.data.token,
    user: res.body.data.user,
    authHeader: { Authorization: `Bearer ${res.body.data.token}` },
  };
}

describe('Applications CRUD, Validation, Search/Filter, Ownership & Stats', () => {
  test('Rejects unauthenticated access to application endpoints', async () => {
    const listRes = await request(app).get('/api/applications');
    const statsRes = await request(app).get('/api/applications/stats');
    const createRes = await request(app).post('/api/applications').send({
      company: 'Stripe',
      role: 'Intern',
    });

    expect(listRes.status).toBe(401);
    expect(statsRes.status).toBe(401);
    expect(createRes.status).toBe(401);
  });

  test('Validates create payload (required fields, URL protocol, status enum, calendar date)', async () => {
    const userA = await createUser('User A', 'a@example.com');

    const res = await request(app)
      .post('/api/applications')
      .set(userA.authHeader)
      .send({
        company: '',
        role: '',
        jobLink: 'javascript:alert(1)',
        status: 'InvalidStage',
        deadline: '2026-02-31',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toEqual(
      expect.objectContaining({
        company: expect.any(String),
        role: expect.any(String),
        jobLink: expect.any(String),
        status: expect.any(String),
        deadline: expect.any(String),
      })
    );
  });

  test('Supports full CRUD and prevents reading, updating, or deleting another user record', async () => {
    const userA = await createUser('User A', 'a@example.com');
    const userB = await createUser('User B', 'b@example.com');

    const created = await request(app)
      .post('/api/applications')
      .set(userA.authHeader)
      .send({
        company: 'Stripe',
        role: 'Backend Intern',
        jobLink: 'https://stripe.com/jobs/1',
        location: 'Bengaluru',
        appliedDate: utcDateOffset(-2),
        deadline: utcDateOffset(3),
        notes: 'Applied via careers portal',
      });

    expect(created.status).toBe(201);
    expect(created.body.data.application.status).toBe('Saved');
    const appId = created.body.data.application._id;

    // Owner read
    const ownerRead = await request(app)
      .get(`/api/applications/${appId}`)
      .set(userA.authHeader);
    expect(ownerRead.status).toBe(200);
    expect(ownerRead.body.data.application.company).toBe('Stripe');

    // Ownership checks for User B
    const bRead = await request(app)
      .get(`/api/applications/${appId}`)
      .set(userB.authHeader);
    expect(bRead.status).toBe(403);

    const bUpdate = await request(app)
      .put(`/api/applications/${appId}`)
      .set(userB.authHeader)
      .send({ status: 'Offer' });
    expect(bUpdate.status).toBe(403);

    const bDelete = await request(app)
      .delete(`/api/applications/${appId}`)
      .set(userB.authHeader);
    expect(bDelete.status).toBe(403);

    // Owner update (cannot overwrite user field, can clear date)
    const ownerUpdate = await request(app)
      .put(`/api/applications/${appId}`)
      .set(userA.authHeader)
      .send({
        status: 'Interview',
        user: userB.user.id,
        deadline: '',
      });
    expect(ownerUpdate.status).toBe(200);
    expect(ownerUpdate.body.data.application.status).toBe('Interview');
    expect(ownerUpdate.body.data.application.user).toBe(userA.user.id);
    expect(ownerUpdate.body.data.application.deadline).toBeNull();

    // Reject empty update body
    const emptyUpdate = await request(app)
      .put(`/api/applications/${appId}`)
      .set(userA.authHeader)
      .send({});
    expect(emptyUpdate.status).toBe(400);

    // Invalid and missing IDs
    const invalidId = await request(app)
      .get('/api/applications/not-an-object-id')
      .set(userA.authHeader);
    expect(invalidId.status).toBe(400);

    const missingId = await request(app)
      .get('/api/applications/507f1f77bcf86cd799439011')
      .set(userA.authHeader);
    expect(missingId.status).toBe(404);

    // Owner delete
    const deleted = await request(app)
      .delete(`/api/applications/${appId}`)
      .set(userA.authHeader);
    expect(deleted.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/applications/${appId}`)
      .set(userA.authHeader);
    expect(afterDelete.status).toBe(404);
  });

  test('Filters by user, searches safely, filters by status, sorts, and paginates', async () => {
    const userA = await createUser('User A', 'a@example.com');
    const userB = await createUser('User B', 'b@example.com');

    await request(app).post('/api/applications').set(userA.authHeader).send({
      company: 'Google',
      role: 'SWE Intern (C++)',
      status: 'Applied',
      deadline: utcDateOffset(5),
    });
    await request(app).post('/api/applications').set(userA.authHeader).send({
      company: 'Vercel',
      role: 'Frontend Intern',
      status: 'Interview',
      deadline: utcDateOffset(2),
    });
    await request(app).post('/api/applications').set(userA.authHeader).send({
      company: 'Linear',
      role: 'Product Intern',
      status: 'Saved',
      deadline: utcDateOffset(10),
    });
    await request(app).post('/api/applications').set(userB.authHeader).send({
      company: 'Figma',
      role: 'Design Intern',
      status: 'Applied',
    });

    // User isolation
    const listB = await request(app).get('/api/applications').set(userB.authHeader);
    expect(listB.status).toBe(200);
    expect(listB.body.data.pagination.total).toBe(1);
    expect(listB.body.data.applications[0].company).toBe('Figma');

    // Regex-safe search
    const searchRes = await request(app)
      .get('/api/applications?search=' + encodeURIComponent('C++'))
      .set(userA.authHeader);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.pagination.total).toBe(1);
    expect(searchRes.body.data.applications[0].company).toBe('Google');

    // Filter by status
    const filterRes = await request(app)
      .get('/api/applications?status=Interview')
      .set(userA.authHeader);
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.data.applications).toHaveLength(1);
    expect(filterRes.body.data.applications[0].company).toBe('Vercel');

    // Sort and paginate
    const page1 = await request(app)
      .get('/api/applications?sortBy=deadline&order=asc&page=1&limit=2')
      .set(userA.authHeader);
    expect(page1.status).toBe(200);
    expect(page1.body.data.applications.map((a) => a.company)).toEqual(['Vercel', 'Google']);
    expect(page1.body.data.pagination).toEqual({
      total: 3,
      page: 1,
      limit: 2,
      totalPages: 2,
      hasNextPage: true,
      hasPrevPage: false,
    });

    const page2 = await request(app)
      .get('/api/applications?sortBy=deadline&order=asc&page=2&limit=2')
      .set(userA.authHeader);
    expect(page2.status).toBe(200);
    expect(page2.body.data.applications.map((a) => a.company)).toEqual(['Linear']);
    expect(page2.body.data.pagination.hasNextPage).toBe(false);
    expect(page2.body.data.pagination.hasPrevPage).toBe(true);

    // Invalid query params
    const badQuery = await request(app)
      .get('/api/applications?limit=100&sortBy=invalid')
      .set(userA.authHeader);
    expect(badQuery.status).toBe(400);
  });

  test('Computes per-status counts, 7-day deadlines, and overdue follow-ups accurately', async () => {
    const userA = await createUser('User A', 'a@example.com');
    const userB = await createUser('User B', 'b@example.com');

    // Active within 7 days + overdue follow-up -> included in both
    await request(app).post('/api/applications').set(userA.authHeader).send({
      company: 'Stripe',
      role: 'Backend Intern',
      status: 'Applied',
      deadline: utcDateOffset(2),
      followUpDate: utcDateOffset(-2),
    });

    // Follow-up due today + deadline at +7 days -> upcoming deadline, NOT overdue follow-up
    await request(app).post('/api/applications').set(userA.authHeader).send({
      company: 'Vercel',
      role: 'Platform Intern',
      status: 'Assessment',
      deadline: utcDateOffset(7),
      followUpDate: utcDateOffset(0),
    });

    // Closed status -> excluded from upcomingDeadlines and overdueFollowUps
    await request(app).post('/api/applications').set(userA.authHeader).send({
      company: 'Meta',
      role: 'SWE Intern',
      status: 'Rejected',
      deadline: utcDateOffset(1),
      followUpDate: utcDateOffset(-3),
    });

    // Outside 7 days -> excluded from upcomingDeadlines
    await request(app).post('/api/applications').set(userA.authHeader).send({
      company: 'Linear',
      role: 'Product Intern',
      status: 'Offer',
      deadline: utcDateOffset(12),
    });

    // Another user's urgent app -> must not appear in User A's stats
    await request(app).post('/api/applications').set(userB.authHeader).send({
      company: 'Figma',
      role: 'Design Intern',
      status: 'Interview',
      deadline: utcDateOffset(1),
      followUpDate: utcDateOffset(-1),
    });

    const statsRes = await request(app)
      .get('/api/applications/stats')
      .set(userA.authHeader);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.total).toBe(4);
    expect(statsRes.body.data.countsByStatus).toEqual({
      Saved: 0,
      Applied: 1,
      Assessment: 1,
      Interview: 0,
      Offer: 1,
      Rejected: 1,
    });
    expect(statsRes.body.data.upcomingDeadlines.map((a) => a.company)).toEqual([
      'Stripe',
      'Vercel',
    ]);
    expect(statsRes.body.data.overdueFollowUps.map((a) => a.company)).toEqual(['Stripe']);
  });
});
