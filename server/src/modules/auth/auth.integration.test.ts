import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  getTestApp,
  closeTestApp,
  uniqueUsername,
  TEST_PASSWORD,
  registerUser,
  authHeader,
} from "../../test/setup.js";

describe("Auth Module", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await getTestApp();
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe("POST /api/auth/register", () => {
    it("registers a new user and returns token + user + endpoints", async () => {
      const username = uniqueUsername();
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: {
          username,
          password: TEST_PASSWORD,
          display_name: "Test User",
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.token).toBeDefined();
      expect(body.expires_at).toBeDefined();
      expect(body.user.username).toBe(username);
      expect(body.user.display_name).toBe("Test User");
      expect(body.user.is_agent).toBe(false);
      expect(body.user.id).toBeDefined();
      expect(body.endpoints).toBeDefined();
      expect(body.endpoints.length).toBeGreaterThan(0);
    });

    it("rejects duplicate username", async () => {
      const username = uniqueUsername();
      await registerUser(app, { username });

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD },
      });

      expect(res.statusCode).toBe(409);
      const body = JSON.parse(res.body);
      expect(body.error).toBe("CONFLICT");
    });

    it("rejects reserved usernames", async () => {
      const reserved = ["admin", "root", "system", "support", "api"];
      for (const username of reserved) {
        const res = await app.inject({
          method: "POST",
          url: "/api/auth/register",
          payload: { username, password: TEST_PASSWORD },
        });
        expect(res.statusCode).toBe(400);
      }
    });

    it("rejects password that is too short", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username: uniqueUsername(), password: "Sh0rt!a" },
      });
      // Caught by Fastify JSON schema minLength validation
      expect(res.statusCode).toBe(400);
    });

    it("rejects password containing username", async () => {
      const username = uniqueUsername();
      const password = `${username}ABC123!@#z`;

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password },
      });

      expect(res.statusCode).toBe(400);
    });

    it("rejects invalid username format", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username: "Invalid User!", password: TEST_PASSWORD },
      });

      expect(res.statusCode).toBe(400);
    });

    it("auto-creates a default project for the new user", async () => {
      const { token } = await registerUser(app);

      const res = await app.inject({
        method: "GET",
        url: "/api/projects",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("POST /api/auth/login", () => {
    it("logs in with valid credentials", async () => {
      const username = uniqueUsername();
      await registerUser(app, { username });

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { username, password: TEST_PASSWORD },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.token).toBeDefined();
      expect(body.user.username).toBe(username);
      expect(body.endpoints).toBeDefined();
    });

    it("rejects invalid password", async () => {
      const username = uniqueUsername();
      await registerUser(app, { username });

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { username, password: "WrongPassword123!" },
      });

      expect(res.statusCode).toBe(401);
    });

    it("rejects non-existent user", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { username: "nonexistent-user-xyz", password: TEST_PASSWORD },
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns current user info", async () => {
      const { token, user } = await registerUser(app);

      const res = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.id).toBe(user.id);
      expect(body.username).toBe(user.username);
    });

    it("returns 401 without auth token", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/auth/me",
      });

      expect(res.statusCode).toBe(401);
    });

    it("returns 401 with invalid token", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader("invalid-token-value"),
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("POST /api/auth/token/regenerate", () => {
    it("regenerates token and invalidates old one", async () => {
      const { token: oldToken } = await registerUser(app);

      const regenRes = await app.inject({
        method: "POST",
        url: "/api/auth/token/regenerate",
        headers: authHeader(oldToken),
      });

      expect(regenRes.statusCode).toBe(200);
      const newBody = JSON.parse(regenRes.body);
      expect(newBody.token).toBeDefined();
      expect(newBody.expires_at).toBeDefined();
      expect(newBody.token).not.toBe(oldToken);

      // New token should work
      const meRes = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(newBody.token),
      });
      expect(meRes.statusCode).toBe(200);

      // Old token should be revoked
      const oldRes = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(oldToken),
      });
      expect(oldRes.statusCode).toBe(401);
    });
  });

  describe("Email registration and verification", () => {
    it("registers with email and returns user without email in register response", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: {
          username,
          password: TEST_PASSWORD,
          email,
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.token).toBeDefined();
      expect(body.user.username).toBe(username);
    });

    it("registers without email (backward compatible)", async () => {
      const username = uniqueUsername();
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);

      // /me should show email as null and email_verified as false
      const meRes = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(body.token),
      });

      const me = JSON.parse(meRes.body);
      expect(me.email).toBeNull();
      expect(me.email_verified).toBe(false);
    });

    it("returns email and email_verified in /auth/me", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;
      const { token } = await registerUser(app, { username });

      // Register a user with email directly
      const regUsername = uniqueUsername();
      const regEmail = `${regUsername}@test.example.com`;
      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username: regUsername, password: TEST_PASSWORD, email: regEmail },
      });
      const regBody = JSON.parse(regRes.body);

      const meRes = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(regBody.token),
      });

      expect(meRes.statusCode).toBe(200);
      const me = JSON.parse(meRes.body);
      expect(me.email).toBe(regEmail);
      expect(me.email_verified).toBe(false);
    });

    it("rejects duplicate email", async () => {
      const email = `${uniqueUsername()}@test.example.com`;

      // First registration with this email
      await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username: uniqueUsername(), password: TEST_PASSWORD, email },
      });

      // Second registration with same email
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username: uniqueUsername(), password: TEST_PASSWORD, email },
      });

      expect(res.statusCode).toBe(409);
      const body = JSON.parse(res.body);
      expect(body.error).toBe("CONFLICT");
    });

    it("rejects invalid email format", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username: uniqueUsername(), password: TEST_PASSWORD, email: "not-an-email" },
      });

      expect(res.statusCode).toBe(400);
    });
  });

  describe("POST /api/auth/verify-email", () => {
    it("verifies email with valid token", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      // Register with email
      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });
      const regBody = JSON.parse(regRes.body);

      // Get the verification token from the database directly
      const user = await app.db
        .selectFrom("users")
        .select(["email_verification_token"])
        .where("id", "=", regBody.user.id)
        .executeTakeFirstOrThrow();

      expect(user.email_verification_token).toBeDefined();
      expect(user.email_verification_token).not.toBeNull();

      // Verify email
      const verifyRes = await app.inject({
        method: "POST",
        url: "/api/auth/verify-email",
        payload: { token: user.email_verification_token },
      });

      expect(verifyRes.statusCode).toBe(200);
      const verifyBody = JSON.parse(verifyRes.body);
      expect(verifyBody.verified).toBe(true);

      // Check /me shows verified
      const meRes = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(regBody.token),
      });

      const me = JSON.parse(meRes.body);
      expect(me.email_verified).toBe(true);
    });

    it("rejects invalid verification token", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/verify-email",
        payload: { token: "invalid-token-value" },
      });

      expect(res.statusCode).toBe(400);
    });

    it("handles already-verified email gracefully", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });
      const regBody = JSON.parse(regRes.body);

      const user = await app.db
        .selectFrom("users")
        .select(["email_verification_token"])
        .where("id", "=", regBody.user.id)
        .executeTakeFirstOrThrow();

      // Verify first time
      await app.inject({
        method: "POST",
        url: "/api/auth/verify-email",
        payload: { token: user.email_verification_token },
      });

      // Token is cleared after verification, so second attempt with same token should fail
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/verify-email",
        payload: { token: user.email_verification_token },
      });

      // Token was cleared, so this is now an invalid token
      expect(res.statusCode).toBe(400);
    });
  });

  describe("POST /api/auth/resend-verification", () => {
    it("resends verification for unverified email", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });
      const regBody = JSON.parse(regRes.body);

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/resend-verification",
        headers: authHeader(regBody.token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.sent).toBe(true);
      expect(body.token).toBeDefined();
    });

    it("rejects resend when no email on account", async () => {
      const { token } = await registerUser(app);

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/resend-verification",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(400);
    });

    it("rejects resend when email already verified", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });
      const regBody = JSON.parse(regRes.body);

      // Verify the email first
      const user = await app.db
        .selectFrom("users")
        .select(["email_verification_token"])
        .where("id", "=", regBody.user.id)
        .executeTakeFirstOrThrow();

      await app.inject({
        method: "POST",
        url: "/api/auth/verify-email",
        payload: { token: user.email_verification_token },
      });

      // Now try to resend
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/resend-verification",
        headers: authHeader(regBody.token),
      });

      expect(res.statusCode).toBe(400);
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/resend-verification",
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("POST /api/auth/forgot-password", () => {
    it("returns 200 and reset token for valid email", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/forgot-password",
        payload: { email },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.message).toBeDefined();
      expect(body.reset_token).toBeDefined();
      expect(body.reset_token).not.toBeNull();
    });

    it("returns 200 with null token for non-existent email (no enumeration)", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/forgot-password",
        payload: { email: "nonexistent@test.example.com" },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.message).toBeDefined();
      expect(body.reset_token).toBeNull();
    });

    it("rejects invalid email format", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/forgot-password",
        payload: { email: "not-an-email" },
      });

      expect(res.statusCode).toBe(400);
    });
  });

  describe("POST /api/auth/reset-password", () => {
    it("resets password with valid token", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;
      const newPassword = "NewSecurePass123!@#";

      await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });

      // Request reset
      const forgotRes = await app.inject({
        method: "POST",
        url: "/api/auth/forgot-password",
        payload: { email },
      });
      const { reset_token } = JSON.parse(forgotRes.body);

      // Reset password
      const resetRes = await app.inject({
        method: "POST",
        url: "/api/auth/reset-password",
        payload: { token: reset_token, new_password: newPassword },
      });

      expect(resetRes.statusCode).toBe(200);
      const resetBody = JSON.parse(resetRes.body);
      expect(resetBody.reset).toBe(true);

      // Verify login with new password works
      const loginRes = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { username, password: newPassword },
      });
      expect(loginRes.statusCode).toBe(200);

      // Verify login with old password fails
      const oldLoginRes = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { username, password: TEST_PASSWORD },
      });
      expect(oldLoginRes.statusCode).toBe(401);
    });

    it("rejects invalid reset token", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/reset-password",
        payload: { token: "invalid-token", new_password: "NewSecurePass123!@#" },
      });

      expect(res.statusCode).toBe(400);
    });

    it("rejects used reset token (one-time use)", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });

      const forgotRes = await app.inject({
        method: "POST",
        url: "/api/auth/forgot-password",
        payload: { email },
      });
      const { reset_token } = JSON.parse(forgotRes.body);

      // Use the token
      await app.inject({
        method: "POST",
        url: "/api/auth/reset-password",
        payload: { token: reset_token, new_password: "FirstReset123!@#" },
      });

      // Try to use same token again
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/reset-password",
        payload: { token: reset_token, new_password: "SecondReset123!@#" },
      });

      expect(res.statusCode).toBe(400);
    });

    it("invalidates existing sessions after reset (token_version incremented)", async () => {
      const username = uniqueUsername();
      const email = `${username}@test.example.com`;

      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD, email },
      });
      const oldToken = JSON.parse(regRes.body).token;

      const forgotRes = await app.inject({
        method: "POST",
        url: "/api/auth/forgot-password",
        payload: { email },
      });
      const { reset_token } = JSON.parse(forgotRes.body);

      await app.inject({
        method: "POST",
        url: "/api/auth/reset-password",
        payload: { token: reset_token, new_password: "ResetPass123!@#" },
      });

      // Old token should be invalid (token_version incremented)
      const meRes = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(oldToken),
      });
      expect(meRes.statusCode).toBe(401);
    });
  });

  describe("POST /api/auth/change-password", () => {
    it("changes password for authenticated user", async () => {
      const username = uniqueUsername();
      const newPassword = "ChangedPass123!@#";

      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD },
      });
      const { token } = JSON.parse(regRes.body);

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/change-password",
        headers: authHeader(token),
        payload: { current_password: TEST_PASSWORD, new_password: newPassword },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.changed).toBe(true);

      // Login with new password works
      const loginRes = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { username, password: newPassword },
      });
      expect(loginRes.statusCode).toBe(200);
    });

    it("rejects incorrect current password", async () => {
      const { token } = await registerUser(app);

      const res = await app.inject({
        method: "POST",
        url: "/api/auth/change-password",
        headers: authHeader(token),
        payload: { current_password: "WrongPassword123!@#", new_password: "NewPass123!@#" },
      });

      expect(res.statusCode).toBe(401);
    });

    it("invalidates existing sessions after change (token_version incremented)", async () => {
      const username = uniqueUsername();

      const regRes = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: { username, password: TEST_PASSWORD },
      });
      const oldToken = JSON.parse(regRes.body).token;

      await app.inject({
        method: "POST",
        url: "/api/auth/change-password",
        headers: authHeader(oldToken),
        payload: { current_password: TEST_PASSWORD, new_password: "ChangedPass123!@#" },
      });

      // Old token should be invalid
      const meRes = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: authHeader(oldToken),
      });
      expect(meRes.statusCode).toBe(401);
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/change-password",
        payload: { current_password: TEST_PASSWORD, new_password: "NewPass123!@#" },
      });

      expect(res.statusCode).toBe(401);
    });
  });
});
