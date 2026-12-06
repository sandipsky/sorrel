// Sessions for customers and staff. One http-only cookie, as Django will use.
import { db, ROLES, now } from './db.js';
import { fail, newToken } from './http.js';

/** Runs before every route: works out who is calling from the session cookie. */
export function attachSession(c) {
  const s = db.sessions[c.cookies.sessionid];
  c.session = s || null;
  const u = s && db.users.find((x) => x.id === s.userId && x.isActive);
  c.user = u && !u.isStaff ? u : null;                      // a signed-in customer
  c.staff = u && u.isStaff && s.verified ? u : null;        // a member of staff who passed both steps
  c.pendingStaff = u && u.isStaff && !s.verified ? u : null;
  c.permissions = c.staff ? ROLES[c.staff.role] || [] : [];
}

export function startSession(c, user, { verified = true } = {}) {
  if (c.cookies.sessionid) delete db.sessions[c.cookies.sessionid];
  const id = newToken();
  db.sessions[id] = { userId: user.id, verified, createdAt: now() };
  c.setCookie('sessionid', id, { maxAge: 60 * 60 * 12 });
  attachSession(c);
}
export function endSession(c) {
  delete db.sessions[c.cookies.sessionid];
  c.clearCookie('sessionid');
}
export const issueCsrf = (c) => { if (!c.cookies.csrftoken) c.setCookie('csrftoken', newToken().slice(0, 32), { httpOnly: false, maxAge: 60 * 60 * 24 * 365 }); };

export const customer = (c) => c.user || fail(401, 'not_authenticated', 'Sign in to continue.');
/** Route guard: staff('orders.view') lets through staff holding that permission. */
export const staff = (permission) => (c) => {
  if (c.pendingStaff) fail(401, 'two_step_required', 'Enter the 6-digit code to finish signing in.');
  if (!c.staff) fail(401, 'not_authenticated', 'Sign in with a staff account.');
  if (permission && !c.permissions.includes(permission)) fail(403, 'permission_denied', `Your role (${c.staff.role}) can’t do that. It needs the "${permission}" permission.`);
};

export const findUserByEmail = (email) => db.users.find((u) => u.email === String(email || '').trim().toLowerCase());

export const customerOut = (u) => ({
  id: u.id, email: u.email, emailVerified: u.emailVerified, firstName: u.firstName, lastName: u.lastName,
  addresses: u.addresses, sizes: u.sizes, preferences: u.preferences, createdAt: u.createdAt,
});
export const staffOut = (u) => ({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, name: `${u.firstName} ${u.lastName}`, initials: u.firstName[0] + u.lastName[0], role: u.role, permissions: ROLES[u.role] || [], isActive: u.isActive });

/** One-off tokens for password resets, email verification and email changes. */
export function makeToken(kind, userId, data = {}) {
  const token = newToken().slice(0, 40);
  db.tokens[token] = { kind, userId, ...data, expiresAt: Date.now() + 60 * 60 * 1000 };
  return token;
}
export function useToken(token, kind) {
  const t = db.tokens[token];
  if (!t || t.kind !== kind || t.expiresAt < Date.now()) fail(422, 'token_invalid', 'That link is wrong or has expired. Ask for a new one.');
  delete db.tokens[token];
  return t;
}
export const checkPassword = (password, field = 'password') => {
  if (String(password || '').length < 8) fail(400, 'validation_error', 'Check the highlighted fields.', { fields: { [field]: ['Use at least 8 characters.'] } });
};
