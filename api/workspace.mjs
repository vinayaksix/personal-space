import { readOrSeedWorkspace, writeWorkspaceToNeon } from './_neon.mjs';

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readRequestBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    return req.body;
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => {
      chunks.push(String(chunk ?? ''));
    });
    req.on('end', () => {
      const text = chunks.join('').trim();
      if (!text) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', (err) => reject(err));
  });
}

export default async function handler(req, res) {
  const method = (req.method ?? 'GET').toUpperCase();

  try {
    if (method === 'GET') {
      const result = await readOrSeedWorkspace();
      sendJson(res, 200, result);
      return;
    }

    if (method === 'PUT' || method === 'POST') {
      const parsed = await readRequestBody(req);
      if (!parsed || typeof parsed !== 'object') {
        sendJson(res, 400, { configured: true, ok: false, error: 'Invalid JSON body' });
        return;
      }
      const saved = await writeWorkspaceToNeon(parsed);
      sendJson(res, 200, saved);
      return;
    }

    res.setHeader('Allow', 'GET, PUT, POST');
    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database request failed';
    sendJson(res, 500, { ok: false, error: message });
  }
}
