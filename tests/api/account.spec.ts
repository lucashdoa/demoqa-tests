import { test, expect } from '../../fixtures/index.js';
import { uniqueUsername, validPassword } from '../../utils/testData.js';
import type {
  ApiErrorResponse,
  CreateUserResponse,
  GenerateTokenResponse,
} from '../../types/index.js';

// TC21 — Account API POST /Account/v1/User: a new user can be created successfully.
test('TC21 - a new user can be created successfully', { tag: '@smoke' }, async ({ accountApi }) => {
  const username = uniqueUsername();
  const password = validPassword();

  const res = await accountApi.createUser(username, password);
  expect(res.status()).toBe(201);

  const body = (await res.json()) as CreateUserResponse;
  expect(body.userID).toBeTruthy();
  expect(body.username).toBe(username);

  const token = (
    await (await accountApi.generateToken(username, password)).json()
  ).token as string;
  await accountApi.deleteUser(body.userID, token);
});

// TC24 — Account API POST /Account/v1/GenerateToken: valid credentials return a usable token.
test('TC24 - valid credentials return a usable token', { tag: '@smoke' }, async ({ accountApi }) => {
  const username = uniqueUsername();
  const password = validPassword();
  const created = (await (await accountApi.createUser(username, password)).json()) as CreateUserResponse;

  const res = await accountApi.generateToken(username, password);
  expect(res.status()).toBe(200);

  const body = (await res.json()) as GenerateTokenResponse;
  expect(body.token).toBeTruthy();
  expect(body.status).toBe('Success');

  await accountApi.deleteUser(created.userID, body.token as string);
});

// TC22 — Account API POST /Account/v1/User: creating a duplicate username is rejected.
test('TC22 - creating a duplicate username is rejected', async ({ accountApi }) => {
  const username = uniqueUsername();
  const password = validPassword();

  const first = await accountApi.createUser(username, password);
  expect(first.status()).toBe(201);
  const created = (await first.json()) as CreateUserResponse;

  const duplicate = await accountApi.createUser(username, password);
  expect(duplicate.status()).toBe(406);

  const token = (
    await (await accountApi.generateToken(username, password)).json()
  ).token as string;
  await accountApi.deleteUser(created.userID, token);
});

// TC25 — Account API POST /Account/v1/GenerateToken: invalid credentials return a Failed status without a 4xx.
test('TC25 - invalid credentials return a Failed status without a 4xx', async ({ accountApi }) => {
  const username = uniqueUsername();
  const password = validPassword();
  const created = (await (await accountApi.createUser(username, password)).json()) as CreateUserResponse;

  const res = await accountApi.generateToken(username, 'WrongPass1!');
  expect(res.status()).toBe(200);

  const body = (await res.json()) as GenerateTokenResponse;
  expect(body.token).toBeNull();
  expect(body.status).toBe('Failed');

  const token = (
    await (await accountApi.generateToken(username, password)).json()
  ).token as string;
  await accountApi.deleteUser(created.userID, token);
});

// TC26 — Account API POST /Account/v1/Authorized: valid credentials report true.
// Authorized only reports true once a token has been generated for the user at
// least once, which `testUser` already does during setup.
test('TC26 - valid credentials report true', async ({ accountApi, testUser }) => {
  const res = await accountApi.isAuthorized(testUser.username, testUser.password);
  expect(res.status()).toBe(200);
  expect(await res.json()).toBe(true);
});

// TC28 — Account API GET /Account/v1/User/{UUID}: an authorized request returns the user profile with books.
test('TC28 - an authorized request returns the user profile with books', async ({
  accountApi,
  testUser,
}) => {
  const res = await accountApi.getUser(testUser.userId, testUser.token);
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body.username).toBe(testUser.username);
  expect(body.books).toEqual([]);
});

// TC30 — Account API DELETE /Account/v1/User/{UUID}: an authorized user can delete their own account.
test('TC30 - an authorized user can delete their own account', async ({ accountApi }) => {
  const username = uniqueUsername();
  const password = validPassword();
  const created = (await (await accountApi.createUser(username, password)).json()) as CreateUserResponse;
  const token = (
    await (await accountApi.generateToken(username, password)).json()
  ).token as string;

  const deleteRes = await accountApi.deleteUser(created.userID, token);
  expect(deleteRes.status()).toBe(204);

  const tokenAfterDelete = await accountApi.generateToken(username, password);
  const bodyAfterDelete = (await tokenAfterDelete.json()) as GenerateTokenResponse;
  expect(bodyAfterDelete.status).toBe('Failed');
});

// TC29 — Account API GET /Account/v1/User/{UUID}: rejected without a valid token.
test('TC29 - GET user is rejected without a valid token', { tag: '@smoke' }, async ({ accountApi }) => {
  const resNoAuth = await accountApi.getUser('00000000-0000-0000-0000-000000000000');
  expect(resNoAuth.status()).toBe(401);
  const bodyNoAuth = (await resNoAuth.json()) as ApiErrorResponse;
  expect(bodyNoAuth.code).toBe('1200');

  const resBadToken = await accountApi.getUser(
    '00000000-0000-0000-0000-000000000000',
    'not-a-real-token',
  );
  expect(resBadToken.status()).toBe(401);
});
