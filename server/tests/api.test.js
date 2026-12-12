import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp();

describe('ResuMatch AI API basic routes & validation', () => {
  it('GET /api/health returns service ok', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'resumatch-ai-api' });
  });

  it('GET /api/resumes blocks unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/resumes');

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/authentication required/i);
  });

  it('POST /api/auth/register rejects missing fields with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'test@example.com' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/required/i);
  });

  it('POST /api/auth/register rejects short passwords with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hasini',
      email: 'hasini@example.com',
      password: '123'
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/at least 6 characters/i);
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/route not found/i);
  });
});
