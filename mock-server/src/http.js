// A very small HTTP layer: routing, JSON, cookies, CORS, CSRF and the one error shape.
// No dependencies, so the server starts with nothing but Node.
import { randomUUID } from 'node:crypto';

export const CONFIG = {
  port: Number(process.env.PORT || 4000),
  delay: Number(process.env.MOCK_DELAY ?? 150),          // ms added to every API response
  csrf: process.env.MOCK_CSRF !== 'off',                 // enforce X-CSRFToken on writes
  persist: process.env.MOCK_PERSIST !== 'off',           // keep changes in data/db.json
  webhookDelay: Number(process.env.MOCK_WEBHOOK_DELAY ?? 1500), // ms before a payment "webhook" lands
};

/** Every error the API returns: { code, message, fields? } */
export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    Object.assign(this, { status, code, extra });
  }
}
export const fail = (status, code, message, extra) => { throw new ApiError(status, code, message, extra); };
export const invalid = (fields, message = 'Check the highlighted fields.') => fail(400, 'validation_error', message, { fields });

/** Checks required fields are present; returns the body for chaining. */
export function need(body, ...names) {
  const fields = {};
  for (const n of names) if (body[n] === undefined || body[n] === null || body[n] === '') fields[n] = ['This field is required.'];
  if (Object.keys(fields).length) invalid(fields);
  return body;
}

const parseCookies = (header = '') =>
  Object.fromEntries(header.split(';').map((p) => p.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 2e6) reject(new ApiError(400, 'validation_error', 'Body too large.')); });
    req.on('end', () => {
      if (!raw) return resolve({});
      const type = req.headers['content-type'] || '';
      try {
        if (type.includes('application/json')) return resolve(JSON.parse(raw));
        if (type.includes('application/x-www-form-urlencoded')) return resolve(Object.fromEntries(new URLSearchParams(raw)));
        resolve({ raw });
      } catch (e) { reject(new ApiError(400, 'validation_error', 'The request body is not valid JSON.')); }
    });
    req.on('error', reject);
  });

export function createApp({ before = [], onWrite = () => {} } = {}) {
  const routes = [];
  const app = {
    routes,
    /** app.on('GET', '/products/:slug', handler). Handlers get a context `c` and return data, or nothing for 204. */
    on(method, path, ...handlers) {
      const keys = [];
      const re = new RegExp('^' + path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
      routes.push({ method, path, re, keys, handlers });
      return app;
    },
    /** Returns a registrar that prefixes every path: const api = app.group('/api/v1') */
    group(prefix, ...shared) {
      const g = (method, path, ...h) => app.on(method, prefix + path, ...shared, ...h);
      for (const m of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) g[m.toLowerCase()] = (path, ...h) => g(m, path, ...h);
      return g;
    },
    async handle(req, res) {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const origin = req.headers.origin;
      const headers = { 'Cache-Control': 'no-store' };
      if (origin) Object.assign(headers, {
        'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin',
        'Access-Control-Allow-Headers': 'Content-Type, X-CSRFToken, Idempotency-Key',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Expose-Headers': 'Retry-After',
      });
      const cookiesOut = [];
      const send = (status, data, type = 'application/json; charset=utf-8') => {
        if (cookiesOut.length) headers['Set-Cookie'] = cookiesOut;
        if (data === undefined || data === null) { res.writeHead(status === 200 ? 204 : status, headers); return res.end(); }
        res.writeHead(status, { ...headers, 'Content-Type': type });
        res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
      };
      if (req.method === 'OPTIONS') return send(204);

      const c = {
        req, res, url, method: req.method, path: url.pathname, params: {}, state: {},
        cookies: parseCookies(req.headers.cookie),
        header: (n) => req.headers[n.toLowerCase()],
        /** One query value, or a default. */
        q: (name, d) => url.searchParams.get(name) ?? d,
        /** Every value of a repeatable query parameter, also accepting a,b,c */
        qa: (name) => url.searchParams.getAll(name).flatMap((v) => v.split(',')).map((v) => v.trim()).filter(Boolean),
        setCookie(name, value, { maxAge = 60 * 60 * 24 * 30, httpOnly = true } = {}) {
          cookiesOut.push(`${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${httpOnly ? '; HttpOnly' : ''}`);
          c.cookies[name] = value;
        },
        clearCookie(name) { cookiesOut.push(`${name}=; Path=/; Max-Age=0; SameSite=Lax`); delete c.cookies[name]; },
        status: 200,
        html: (body) => { c.state.raw = [body, 'text/html; charset=utf-8']; },
        baseUrl: `http://${req.headers.host}`,
      };

      try {
        const match = routes.find((r) => r.method === req.method && r.re.test(c.path));
        if (!match) {
          const other = routes.some((r) => r.re.test(c.path));
          fail(other ? 405 : 404, 'not_found', other ? `${req.method} is not supported on ${c.path}.` : `No endpoint at ${c.path}.`);
        }
        match.re.exec(c.path).slice(1).forEach((v, i) => (c.params[match.keys[i]] = decodeURIComponent(v)));
        c.route = match;
        c.body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await readBody(req) : {};

        const isApi = c.path.startsWith('/api/');
        if (isApi) {
          // Developer switches: ?__delay=2000 slows one request, ?__status=500 makes it fail
          const delay = Number(c.q('__delay', CONFIG.delay));
          if (delay) await new Promise((r) => setTimeout(r, delay));
          const forced = Number(c.q('__status', 0));
          if (forced) fail(forced, forced === 429 ? 'rate_limited' : 'server_error', `Forced ${forced} from ?__status.`);
          if (CONFIG.csrf && req.method !== 'GET' && (!c.cookies.csrftoken || c.header('x-csrftoken') !== c.cookies.csrftoken))
            fail(403, 'csrf_failed', 'The X-CSRFToken header is missing or does not match the csrftoken cookie. Call GET /api/v1/auth/csrf first.');
        }
        for (const fn of before) await fn(c);
        let out;
        for (const h of match.handlers) out = await h(c);
        if (req.method !== 'GET') onWrite();
        if (c.state.raw) return send(c.status, ...c.state.raw);
        send(c.status, out);
      } catch (e) {
        if (e instanceof ApiError) {
          if (e.status === 429) headers['Retry-After'] = '30';
          return send(e.status, { code: e.code, message: e.message, ...e.extra });
        }
        console.error(e);
        send(500, { code: 'server_error', message: 'The mock server hit a bug: ' + e.message });
      }
    },
  };
  return app;
}

export const newId = () => randomUUID();
export const newToken = () => randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
