import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 5173;
const host = process.env.HOST || '127.0.0.1';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

// Storage for submissions (in-memory for demo)
const submissions = [];

async function handleSubmit(req, res) {
  let body = '';
  
  for await (const chunk of req) {
    body += chunk.toString();
    if (body.length > 1e6) {
      res.writeHead(413).end('Payload too large');
      return;
    }
  }

  try {
    const data = JSON.parse(body);
    
    // Validate submission
    if (!data.solution || !data.width || !data.height) {
      res.writeHead(400, { 'Content-Type': 'application/json' }).end(
        JSON.stringify({ success: false, message: 'Missing required fields' })
      );
      return;
    }

    // Calculate a simple score (based on completion speed)
    const timeBonus = Math.max(0, 300 - data.time); // 5 minutes base
    const score = Math.floor(100 + (timeBonus / 10));

    // Store submission
    const submission = {
      id: submissions.length + 1,
      timestamp: new Date().toISOString(),
      ...data,
      score
    };
    submissions.push(submission);

    console.log('Submission received:', submission.id, 'Score:', score);

    res.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({ 
        success: true, 
        score: score,
        id: submission.id 
      })
    );
  } catch (error) {
    console.error('Submit error:', error);
    res.writeHead(400, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({ success: false, message: 'Invalid JSON' })
    );
  }
}

const server = createServer(async (req, res) => {
  // Handle API requests
  if (req.url === '/api/submit' && req.method === 'POST') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
      res.writeHead(200).end();
      return;
    }
    
    return handleSubmit(req, res);
  }

  // Handle static files
  const url = new URL(req.url, 'http://' + req.headers.host);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';

  const target = normalize(join(root, pathname));
  if (!target.startsWith(root) || target.includes('..' + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  try {
    const info = await stat(target);
    if (info.isDirectory()) {
      res.writeHead(301, { Location: pathname + '/' }).end();
      return;
    }
    const data = await readFile(target);
    res.writeHead(200, {
      'Content-Type': types[extname(target).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
});

server.listen(port, host, () => {
  console.log('  Nonogram');
  console.log('  Local:   http://localhost:' + port + '/');
  console.log('  Ready. Press Ctrl+C to stop.');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}

