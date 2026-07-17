import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { CreateUserResponse, GenerateTokenResponse } from '../types/index.js';

/**
 * Thin wrapper around the DemoQA Account endpoints.
 * Methods return the raw APIResponse so callers/tests assert on status code
 * and body independently — several DemoQA endpoints (GenerateToken,
 * Authorized) return HTTP 200 even for failed auth, so status alone is not
 * a reliable success signal.
 */
export class AccountApiClient {
  constructor(private readonly request: APIRequestContext) {}

  createUser(userName: string, password: string): Promise<APIResponse> {
    return this.request.post('/Account/v1/User', {
      data: { userName, password },
    });
  }

  generateToken(userName: string, password: string): Promise<APIResponse> {
    return this.request.post('/Account/v1/GenerateToken', {
      data: { userName, password },
    });
  }

  isAuthorized(userName: string, password: string): Promise<APIResponse> {
    return this.request.post('/Account/v1/Authorized', {
      data: { userName, password },
    });
  }

  getUser(userId: string, token?: string): Promise<APIResponse> {
    return this.request.get(`/Account/v1/User/${userId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  deleteUser(userId: string, token: string): Promise<APIResponse> {
    return this.request.delete(`/Account/v1/User/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async createUserAndToken(
    userName: string,
    password: string,
  ): Promise<{ userId: string; token: string }> {
    const createRes = await this.createUser(userName, password);
    const created = (await createRes.json()) as CreateUserResponse;

    const tokenRes = await this.generateToken(userName, password);
    const tokenBody = (await tokenRes.json()) as GenerateTokenResponse;

    return { userId: created.userID, token: tokenBody.token ?? '' };
  }
}
