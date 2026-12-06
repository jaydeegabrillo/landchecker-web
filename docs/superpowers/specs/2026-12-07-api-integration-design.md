# Connect accounts to landchecker-api (design)

## Intent

The owner asked to integrate the endpoints on landchecker-api's `feature/users-auth` branch (Swagger at http://localhost:3000/api-docs). Those endpoints cover:

- sign up, log in and log out
- showing, updating and deleting your own account
- the `/cable` WebSocket with `UserChannel`

There are no property or watchlist endpoints yet, so those keep the fake API.

## Decisions (my calls)

- **HTTP client:** `src/api/http.ts` uses `fetch` against `apiUrl`, which comes from `VITE_API_URL`. Every non-2xx response becomes an `ApiError(code, message, details)`, with an added `status` and `retryAfter` (taken from the `Retry-After` header on 429). A failed fetch becomes the code `network` with the message "Can't reach the server. Check your connection and try again."
- **Auth calls:** `src/api/authApi.ts` holds `signUp`, `logIn`, `logOut`, `getUser`, `updateUser` and `deleteUser`, matching the Swagger bodies (`{ user: {...} }` for /users).
- **Session:** `src/auth/AuthContext.tsx` stores `{ token, expiresAt, user }` in `localStorage` under the key `landchecker.session`.
  - A stored session that has expired is dropped on load.
  - On load, `GET /users/:id` checks the token and refreshes the name and email.
  - Any 401 clears the session.
  - A timer signs the user out when `expires_at` passes.
  - Why localStorage: it survives reloads for the token's 24 hours. The cost is that a script injected into the page (XSS) could read the token. Nothing renders untrusted HTML today.
- **Sign up:** the API doesn't log the new user in, so after `POST /users` the app calls `POST /login` with the same details and goes to Explore. If that login fails (for example because of the rate limit), the user goes to /login with "Account created. Log in to continue."
- **Log in:** on success, the app returns to the page that sent the user to /login, or Explore if there wasn't one. If the user is already logged in, /login sends them to /account.
- **Rate limits:** a 429 shows "Too many attempts. Try again in N minutes." (or seconds, when it's under a minute).
- **Header:**
  - Logged out, the header shows "Log in".
  - Logged in, it shows a pill with the user's first name linking to /account. Below 440px wide it shows a person icon instead, with screen readers hearing "Account".
- **/account page:**
  - It sends the user to /login if they aren't logged in.
  - Details: it shows the name and email, plus a form to change both (PATCH sends only the fields that changed).
  - Password: changing it ends every session, so the app clears the local session and goes to /login with "Password changed. Log in with your new password."
  - Log out: calls `DELETE /logout`. The local session is cleared even if the request fails.
  - Delete: an inline confirmation ("Delete your account? This can't be undone."), then `DELETE /users/:id`, then the session is cleared and the user lands on Explore.
- **WebSocket:** `src/auth/cable.ts` uses a raw `WebSocket` with no new dependency.
  - It opens `ws(s)://<api>/cable?token=` while logged in.
  - On `welcome` it subscribes to `UserChannel`.
  - On `disconnect` with `reconnect: false` (a revoked or expired token, or a deleted account) it clears the session. This means logging out from another tab or device, or changing the password there, logs this tab out too.
  - Other closes reconnect after 3 seconds while the session lasts.
  - Channel messages go to `onUserMessage` listeners. The server sends none yet.
- **Unchanged:** properties, the watchlist and live property updates stay on the fake API. The README says which parts are real.
- **Tests:**
  - `fetch` is stubbed per test through `src/test/mockApi.ts`, and a fake `WebSocket` class is stubbed in `src/test/setup.ts`. No test reaches the network.
  - `localStorage` is cleared after each test.
  - The existing login and register page tests move from the fake's magic values (`wrong`, `taken@example.com`) to stubbed API responses.
- **Checking it for real:** at the end, a browser run against the running API covers sign-up, header name, account edit, log out, log in, and a logout from another tab ending this tab's session.
