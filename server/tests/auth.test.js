const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');

describe('Auth & Core API Middleware', () => {
  test('GET /api/health returns 200 with connected database status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('POST /api/auth/register creates user, hashes password, and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('aarav@example.com');
    expect(res.body.data.user.password).toBeUndefined();

    const savedUser = await User.findOne({ email: 'aarav@example.com' }).select('+password');
    expect(savedUser).not.toBeNull();
    expect(savedUser.password).not.toBe('Password123');
  });

  test('POST /api/auth/register rejects invalid inputs with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'bad-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toEqual(
      expect.objectContaining({
        name: expect.any(String),
        email: expect.any(String),
        password: expect.any(String),
      })
    );
  });

  test('POST /api/auth/register rejects duplicate email (case-insensitive) with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Aarav Two',
      email: 'AARAV@example.com',
      password: 'Password123',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
  });

  test('POST /api/auth/login succeeds with valid credentials and fails with wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });

    const success = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'Password123',
    });
    expect(success.status).toBe(200);
    expect(success.body.data.token).toBeTruthy();

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'WrongPassword',
    });
    expect(wrongPwd.status).toBe(401);
    expect(wrongPwd.body.success).toBe(false);
  });

  test('GET /api/auth/me handles valid, missing, invalid, and expired tokens', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });
    const { token, user } = reg.body.data;

    const valid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(valid.status).toBe(200);
    expect(valid.body.data.user.email).toBe('aarav@example.com');

    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer bad.jwt.token');
    expect(invalid.status).toBe(401);

    const expiredToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
      expiresIn: '-1s',
    });
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expired.status).toBe(401);
    expect(expired.body.message).toMatch(/expired/i);
  });

  test('POST /api/auth/logout succeeds when authenticated', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });

    const unauth = await request(app).post('/api/auth/logout');
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('Unknown route returns 404 JSON error', async () => {
    const res = await request(app).get('/api/not-a-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
