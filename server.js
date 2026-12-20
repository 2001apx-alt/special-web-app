const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { extractJsonArray, normalizeScene } = require('./lib/sceneUtils');

loadDotEnv(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function buildFallbackScenes(topic, language = 'Hinglish', sceneCount = 4) {
  const cleanTopic = String(topic || 'Untold History').trim();
  const isHindi = /hindi/i.test(language);
  const templates = isHindi
    ? [
        {
          title: 'शुरुआत (Hook)',
          narration: `${cleanTopic} की कहानी वहाँ से शुरू होती है, जहाँ ज़्यादातर लोग देखना बंद कर देते हैं।`,
          caption: `${cleanTopic}: एक अनसुनी शुरुआत`,
          visualPrompt: `Cinematic wide shot introducing ${cleanTopic}, moody documentary lighting, subtle film grain`,
          bgStart: '#0f172a',
          bgEnd: '#3b0f1e',
          accent: '#e63946',
          transition: 'kenburns',
          duration: 5,
        },
        {
          title: 'पृष्ठभूमि (Context)',
          narration: `इस विषय को समझने के लिए हमें इसके पीछे के महत्वपूर्ण मोड़ और तथ्यों को देखना होगा।`,
          caption: 'मुख्य कारण और ऐतिहासिक संदर्भ',
          visualPrompt: `Archival timeline animation showing key moments of ${cleanTopic}, dark studio aesthetic`,
          bgStart: '#111827',
          bgEnd: '#1e293b',
          accent: '#f59e0b',
          transition: 'fade',
          duration: 6,
        },
        {
          title: 'बड़ा मोड़ (Turning Point)',
          narration: `एक निर्णायक घटना ने पूरी दिशा बदल दी और इसका असर आज भी साफ दिखाई देता है।`,
          caption: 'वह पल जिसने सब बदल दिया',
          visualPrompt: `Dramatic zoom-in documentary visual highlighting the turning point of ${cleanTopic}`,
          bgStart: '#1f1118',
          bgEnd: '#0d0e11',
          accent: '#e63946',
          transition: 'slide',
          duration: 6,
        },
        {
          title: 'निष्कर्ष (Outro)',
          narration: `तो अगली बार जब आप ${cleanTopic} के बारे में सुनें, तो इसकी पूरी कहानी ज़रूर याद रखें।`,
          caption: 'पूरी कहानी का सार — Subscribe करें',
          visualPrompt: `Calm closing frame for ${cleanTopic} documentary with subtle moving particles`,
          bgStart: '#0d0e11',
          bgEnd: '#172554',
          accent: '#38bdf8',
          transition: 'fade',
          duration: 5,
        },
      ]
    : [
        {
          title: 'The Hook',
          narration: `The story of ${cleanTopic} begins in a way most people completely overlook.`,
          caption: `${cleanTopic}: The untold beginning`,
          visualPrompt: `Cinematic wide establishing shot for ${cleanTopic}, moody documentary lighting`,
          bgStart: '#0f172a',
          bgEnd: '#3b0f1e',
          accent: '#e63946',
          transition: 'kenburns',
          duration: 5,
        },
        {
          title: 'Historical Context',
          narration: `To understand what happened next, we need to look closely at the forces shaping this moment.`,
          caption: 'Key context and turning forces',
          visualPrompt: `Animated archival map and timeline graphics for ${cleanTopic}`,
          bgStart: '#111827',
          bgEnd: '#1e293b',
          accent: '#f59e0b',
          transition: 'fade',
          duration: 6,
        },
        {
          title: 'Turning Point',
          narration: `Then came the pivotal decision that changed everything and still echoes today.`,
          caption: 'The moment everything shifted',
          visualPrompt: `High-contrast slow zoom documentary frame depicting the climax of ${cleanTopic}`,
          bgStart: '#1f1118',
          bgEnd: '#0d0e11',
          accent: '#e63946',
          transition: 'slide',
          duration: 6,
        },
        {
          title: 'Closing Takeaway',
          narration: `Next time you hear about ${cleanTopic}, remember the deeper story behind the headline.`,
          caption: 'The takeaway behind the story',
          visualPrompt: `Minimal closing title card frame for ${cleanTopic} with soft ambient motion`,
          bgStart: '#0d0e11',
          bgEnd: '#172554',
          accent: '#38bdf8',
          transition: 'fade',
          duration: 5,
        },
      ];

  const count = Math.max(1, Math.min(8, Number(sceneCount) || 4));
  return templates.slice(0, count).map((item, idx) => normalizeScene(item, idx));
}

async function handleGenerate(req, res) {
  try {
    const body = await readJsonBody(req);
    const topic = String(body.topic || '').trim();
    const language = String(body.language || 'Hindi').trim();
    const style = String(body.style || 'Documentary').trim();
    const sceneCount = Math.max(2, Math.min(8, Number(body.sceneCount) || 4));

    if (!topic) {
      return sendJson(res, 400, { error: 'Topic is required.' });
    }

    const baseUrl = (body.gateway?.baseUrl || process.env.GATEWAY_BASE_URL || '').replace(/\/+$/, '');
    const apiKey = body.gateway?.apiKey || process.env.GATEWAY_API_KEY || '';
    const model = body.gateway?.model || process.env.GATEWAY_MODEL || 'gpt-4o-mini';

    if (!baseUrl || !apiKey || apiKey === 'your_api_key_here') {
      return sendJson(res, 200, {
        source: 'local-template',
        warning: 'No live gateway API key configured. Returned structured local storyboard scenes.',
        scenes: buildFallbackScenes(topic, language, sceneCount),
      });
    }

    const systemPrompt = [
      'You are a documentary & animated video storyboard director.',
      'Return ONLY a valid JSON array of scene objects.',
      'Each object must have: title, narration, caption, visualPrompt, duration (number 3-12), transition ("fade"|"kenburns"|"slide"|"cut"), bgStart (hex), bgEnd (hex), accent (hex).',
    ].join(' ');

    const userPrompt = `Create a ${sceneCount}-scene ${style} video storyboard in ${language} about: "${topic}". Keep captions concise and punchy for on-screen subtitles.`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return sendJson(res, 502, {
        error: `Custom gateway returned HTTP ${response.status}`,
        details: errorText.slice(0, 300),
      });
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const parsed = extractJsonArray(content);

    if (!parsed || parsed.length === 0) {
      return sendJson(res, 200, {
        source: 'local-template-fallback',
        warning: 'Gateway response was not valid scene JSON; fell back to structured scenes.',
        scenes: buildFallbackScenes(topic, language, sceneCount),
      });
    }

    return sendJson(res, 200, {
      source: 'custom-gateway',
      model,
      scenes: parsed.map((scene, idx) => normalizeScene(scene, idx)),
    });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
}

function serveStatic(req, res) {
  const reqPath = (req.url || '/').split('?')[0];
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const resolved = path.resolve(PUBLIC_DIR, `.${safePath}`);

  if (!resolved.startsWith(PUBLIC_DIR) || safePath.includes('.env')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return;
  }

  if (req.url === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      gatewayConfigured: Boolean(
        process.env.GATEWAY_BASE_URL &&
          process.env.GATEWAY_API_KEY &&
          process.env.GATEWAY_API_KEY !== 'your_api_key_here'
      ),
      model: process.env.GATEWAY_MODEL || 'gpt-4o-mini',
    });
  }

  if (req.url === '/api/generate' && req.method === 'POST') {
    return handleGenerate(req, res);
  }

  serveStatic(req, res);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Documentary Video Studio running at http://localhost:${PORT}`);
  });
}

module.exports = { server, buildFallbackScenes };
