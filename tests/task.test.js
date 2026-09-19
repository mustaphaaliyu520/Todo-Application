const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');

describe('Authentication & Task Middleware Tests', () => {
  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('should redirect unauthenticated users accessing /tasks to /login', async () => {
    const res = await request(app).get('/tasks');
    expect(res.statusCode).toEqual(302);
    expect(res.header.location).toBe('/login');
  });

  it('should render the login page at /login', async () => {
    const res = await request(app).get('/login');
    expect(res.statusCode).toEqual(200);
    expect(res.text).toContain('Login');
  });

  it('should render the registration page at /register', async () => {
    const res = await request(app).get('/register');
    expect(res.statusCode).toEqual(200);
    expect(res.text).toContain('Register');
  });
});