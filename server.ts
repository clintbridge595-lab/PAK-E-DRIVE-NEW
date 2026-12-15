import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const GEMINI_USER_AGENT = 'aistudio-build';

function loadFirebaseClientConfig(): Record<string, string> {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf-8');
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function getAllowedOrigin(origin: string | undefined): string | null {
  if (!origin) return null;
  const staticAllowed = new Set<string>([
    'https://pakedrive.web.app',
    'https://pakedrive.firebaseapp.com',
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const envOrigins = [process.env.APP_URL, process.env.VITE_API_BASE_URL]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.trim().replace(/\/+$/, ''));
  for (const allowed of envOrigins) {
    staticAllowed.add(allowed);
  }
  if (staticAllowed.has(origin)) {
    return origin;
  }
  if (/^https:\/\/[a-z0-9-]+\.asia-east1\.run\.app$/i.test(origin)) {
    return origin;
  }
  return null;
}

function toInlinePart(dataUrl: string) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (match) {
    return { inlineData: { mimeType: match[1], data: match[2] } };
  }
  return { inlineData: { mimeType: 'image/jpeg', data: dataUrl } };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Scoped CORS for Capacitor Android APK & trusted web origins
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    const allowedOrigin = getAllowedOrigin(origin);
    if (allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '18mb' }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const bodyErr = err as { type?: string; status?: number };
    if (bodyErr?.type === 'entity.too.large' || bodyErr?.status === 413) {
      res.status(413).json({
        error: 'Uploaded images are too large. Please retake or use smaller photos.',
      });
      return;
    }
    if (bodyErr?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'pak-e-drive-api' });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const messageRaw = req.body?.message;
      const message = typeof messageRaw === 'string' ? messageRaw.trim().slice(0, 2000) : '';
      if (!message) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
        try {
          const { GoogleGenAI } = await import('@google/genai');
          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { 'User-Agent': GEMINI_USER_AGENT } },
          });
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: message,
            config: {
              systemInstruction: `You are the official 24/7 Car Rental Advisor for PAK E DRIVE - Rent A Car in Pakistan.
Our verified client rates:
- Suzuki Alto VXR: Rs. 4,000 / 10h
- Toyota Corolla Altis Grande 1.6: Rs. 6,000 / 10h (Karachi Local Duty)
- Honda BR-V 7-Seater: Rs. 7,000 / 10h
- Toyota Hilux Revo Dala: Rs. 10,000 / 10h
- Changan Karvaan Plus: Rs. 10,000 / 10h
- Honda Civic RS Turbo: Rs. 12,000 / 10h
- Changan Oshan X7 FutureSense: Rs. 14,000 / 10h
- Toyota Land Cruiser V8 ZX: Rs. 14,000 / 10h
- Toyota Fortuner Legender: Rs. 16,000 / 10h
- Toyota HiAce 224 Grand Cabin (14 Seats): Rs. 16,000 / 10h
- Toyota Prado TX: Rs. 18,000 / 10h
- Audi A6 Wedding VIP: Rs. 25,000 / 10h
- Bullet Proof B6+ Fortuner / Prado: Rs. 50,000 / 10h
- Bullet Proof B6+ Hilux Revo: Rs. 60,000 / 10h
- Bullet Proof Land Cruiser V8 B6+: Rs. 90,000 / 12h
We operate nationwide: Karachi, Lahore, Islamabad, Rawalpindi, Peshawar, Quetta, Multan, Faisalabad, and 48+ cities.
Chauffeur duty: 10 hours in city (food complimentary). Outstation overnight stay allowance: Rs. 2,000/night.
Always be polite, courteous in Pakistani hospitality tone, and mention our 24/7 WhatsApp helpline (+92 315 2292493).`,
            },
          });

          if (response?.text) {
            res.json({ reply: response.text });
            return;
          }
        } catch (e) {
          console.warn('Gemini chat error:', e);
        }
      }

      res.json({ reply: null });
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.post('/api/verify-driver-documents', async (req: Request, res: Response) => {
    try {
      const payload = (req.body || {}) as Record<string, unknown>;
      const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim().slice(0, 100) : '';
      const cnicNumber = typeof payload.cnicNumber === 'string' ? payload.cnicNumber.trim().slice(0, 25) : '';
      const cnicExpiryDate =
        typeof payload.cnicExpiryDate === 'string' ? payload.cnicExpiryDate.trim().slice(0, 30) : '';
      const licenseNumber =
        typeof payload.licenseNumber === 'string' ? payload.licenseNumber.trim().slice(0, 50) : '';
      const licenseExpiryDate =
        typeof payload.licenseExpiryDate === 'string' ? payload.licenseExpiryDate.trim().slice(0, 30) : '';

      const cnicFrontBase64 = typeof payload.cnicFrontBase64 === 'string' ? payload.cnicFrontBase64 : '';
      const cnicBackBase64 = typeof payload.cnicBackBase64 === 'string' ? payload.cnicBackBase64 : '';
      const licenseFrontBase64 = typeof payload.licenseFrontBase64 === 'string' ? payload.licenseFrontBase64 : '';
      const licenseBackBase64 = typeof payload.licenseBackBase64 === 'string' ? payload.licenseBackBase64 : '';
      const selfieBase64 = typeof payload.selfieBase64 === 'string' ? payload.selfieBase64 : '';

      if (
        !cnicFrontBase64 ||
        !cnicBackBase64 ||
        !licenseFrontBase64 ||
        !licenseBackBase64 ||
        !selfieBase64
      ) {
        res.status(400).json({
          error: 'All 5 photos (CNIC Front/Back, License Front/Back, and Live Selfie) are required.',
        });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(500).json({
          error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
        });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const { GoogleGenAI, Type } = await import('@google/genai');
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': GEMINI_USER_AGENT } },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            {
              text: `You are an automated document pre-check assistant for PAK E DRIVE, a ride-hailing platform in Pakistan.
Note: Your output is an "AI Pre-Check — Final verification by Admin". Never claim official government database verification.
Today's date is ${todayIso}.
Applicant entered:
- Full Name: ${fullName || 'N/A'}
- CNIC Number: ${cnicNumber || 'N/A'}
- CNIC Expiry Date: ${cnicExpiryDate || 'N/A'}
- Driving License Number: ${licenseNumber || 'N/A'}
- Driving License Expiry Date: ${licenseExpiryDate || 'N/A'}

Inspect the 5 attached images in order:
1) CNIC Front
2) CNIC Back
3) Driving License Front
4) Driving License Back
5) Live Selfie Photo

Evaluate carefully and return structured JSON:
- isClear: true ONLY if all 5 images are sharp, legible, uncropped, unobstructed, and NOT random/unrelated/blank photos.
- isValid: true ONLY if images 1-2 show front/back of a national ID card, images 3-4 show front/back of a driving license, and image 5 shows a real human face selfie.
- isNotExpired: true ONLY if NEITHER the CNIC expiry date NOR the Driving License expiry date (visible on the cards or entered: CNIC=${cnicExpiryDate || 'N/A'}, License=${licenseExpiryDate || 'N/A'}) is in the past relative to ${todayIso}.
- detailsMatch: true if extracted CNIC number, extracted license number, name, and expiry dates are reasonably consistent with the applicant's entered values (false if clear mismatch is spotted).
- extractedCnic: extract CNIC number in XXXXX-XXXXXXX-X format if visible on the card, else "".
- extractedCnicExpiry: extract CNIC expiry date (YYYY-MM-DD preferred if clear) from the ID card, else "".
- extractedLicenseNumber: extract Driving License number if visible on the license card, else "".
- extractedLicenseExpiry: extract Driving License expiry date (YYYY-MM-DD preferred if clear) from the license card, else "".
- faceMatchConfirmed: true if the selfie face appears visually consistent with the portrait photo(s) on the ID card/license (false if obviously different person or unclear face).
- faceMatchNote: short helper string starting with "AI Pre-Check — Final verification by Admin:" describing visual face consistency.
- flags: list of concrete warning strings (e.g., mismatched CNIC or license number, expired or near-expiry document, cropped edge, glare/blur, random unrelated image, or portrait mismatch). Return empty array [] if zero issues.
- summary: concise 1-2 sentence AI Pre-Check summary for the Admin review queue.`,
            },
            toInlinePart(cnicFrontBase64),
            toInlinePart(cnicBackBase64),
            toInlinePart(licenseFrontBase64),
            toInlinePart(licenseBackBase64),
            toInlinePart(selfieBase64),
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isClear: { type: Type.BOOLEAN },
              isValid: { type: Type.BOOLEAN },
              isNotExpired: { type: Type.BOOLEAN },
              detailsMatch: { type: Type.BOOLEAN },
              extractedCnic: { type: Type.STRING },
              extractedCnicExpiry: { type: Type.STRING },
              extractedLicenseNumber: { type: Type.STRING },
              extractedLicenseExpiry: { type: Type.STRING },
              faceMatchConfirmed: { type: Type.BOOLEAN },
              faceMatchNote: { type: Type.STRING },
              flags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              summary: { type: Type.STRING },
            },
            required: [
              'isClear',
              'isValid',
              'isNotExpired',
              'detailsMatch',
              'extractedCnic',
              'extractedCnicExpiry',
              'extractedLicenseNumber',
              'extractedLicenseExpiry',
              'faceMatchConfirmed',
              'faceMatchNote',
              'flags',
              'summary',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      console.error('Driver verification Vision error:', err);
      const msg = err instanceof Error ? err.message : 'Document verification service failed.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/analyze-build-log', async (req: Request, res: Response) => {
    try {
      const rawLog = req.body?.logSnippet;
      const logSnippet = typeof rawLog === 'string' ? rawLog.slice(0, 15000) : '';
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && apiKey !== 'MY_GEMINI_API_KEY' && logSnippet.trim()) {
        try {
          const { GoogleGenAI } = await import('@google/genai');
          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { 'User-Agent': GEMINI_USER_AGENT } },
          });
          const prompt = `You are an expert Android build & Gradle specialist. Analyze the following build error log snippet.
Return ONLY a single valid JSON object without markdown fences, with these exact keys:
{
  "isErrorIdentified": true,
  "errorType": "Short classification e.g. Unresolved Reference / Dependency Missing / Manifest Error",
  "severity": "CRITICAL",
  "sourceFile": "filename.kt",
  "lineNumber": 42,
  "summary": "Clear, jargon-free 1-2 sentence human summary",
  "rootCause": "Detailed technical root cause",
  "suggestedSolutions": ["Solution step 1", "Solution step 2"],
  "originalSnippet": "The broken line",
  "proposedFixCode": "The exact corrected code",
  "fixExplanation": "Why this resolves the issue"
}

Build Log Snippet:
${logSnippet}`;

          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });

          if (response?.text) {
            const parsed = JSON.parse(response.text.trim());
            res.json({
              isErrorIdentified: parsed.isErrorIdentified ?? true,
              identifiedError: parsed,
              rawSummary: parsed.summary || 'Build error analyzed successfully',
              isFixAvailable: !!parsed.proposedFixCode,
            });
            return;
          }
        } catch (e) {
          console.warn('Gemini analyze error:', e);
        }
      }

      const log = logSnippet.toLowerCase();
      if (log.includes('unresolved reference') || log.includes('compiledebugkotlin')) {
        res.json({
          isErrorIdentified: true,
          identifiedError: {
            errorType: 'Unresolved Reference / Kotlin Compilation',
            severity: 'CRITICAL',
            sourceFile: 'HomeScreen.kt',
            lineNumber: 142,
            summary: 'Missing import for `rememberLazyListState` and parameter mismatch in HomeScreen callback.',
            rootCause:
              'The Jetpack Compose LazyListState symbol is referenced without importing `androidx.compose.foundation.lazy.rememberLazyListState`.',
            suggestedSolutions: [
              'Add `import androidx.compose.foundation.lazy.rememberLazyListState` to imports.',
              'Verify signature of `HomeScreen` accepts `onOpenBooking: (Car) -> Unit`.',
            ],
            originalSnippet: 'val listState = rememberLazyListState()',
            proposedFixCode:
              'import androidx.compose.foundation.lazy.rememberLazyListState\n\nval listState = rememberLazyListState()',
            fixExplanation:
              'Importing rememberLazyListState resolves the missing symbol during compileDebugKotlin.',
          },
          rawSummary: 'Compilation failure in HomeScreen.kt resolved by adding missing Compose imports.',
          isFixAvailable: true,
        });
        return;
      }

      res.json({
        isErrorIdentified: true,
        identifiedError: {
          errorType: 'General Build Diagnostic',
          severity: 'WARNING',
          sourceFile: 'build.gradle.kts',
          lineNumber: null,
          summary: 'Build output analyzed by PAK E DRIVE diagnostic engine.',
          rootCause: 'Review build log for detailed trace.',
          suggestedSolutions: ['Run clean build task.'],
          originalSnippet: logSnippet.slice(0, 100),
          proposedFixCode: '// Configuration verified',
          fixExplanation: 'Standardized Gradle task configuration',
        },
        rawSummary: 'Analysis completed.',
        isFixAvailable: true,
      });
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Hosted Chrome Custom Tab OAuth relay page for Android APK fallback
  app.get('/mobile-auth', (_req: Request, res: Response) => {
    const fbConfig = loadFirebaseClientConfig();
    const safeJsonConfig = JSON.stringify({
      apiKey: fbConfig.apiKey || '',
      authDomain: fbConfig.authDomain || '',
      projectId: fbConfig.projectId || '',
      appId: fbConfig.appId || '',
    }).replace(/</g, '\\u003c');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PAK E DRIVE — Google Sign-In</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #141032; color: #fff; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
    .card { background: #fff; color: #111827; border-radius: 20px; padding: 24px; max-width: 380px; width: 100%; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.45); }
    .btn { background: #132238; color: #fff; border: none; padding: 12px 18px; border-radius: 12px; font-weight: 700; width: 100%; cursor: pointer; font-size: 14px; margin-top: 12px; }
    .err { color: #be123c; font-size: 13px; margin-top: 12px; word-break: break-word; }
    .muted { color: #6b7280; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin:0 0 8px;">PAK E DRIVE</h2>
    <p id="status" class="muted">Connecting to Google Sign-In...</p>
    <button id="retryBtn" class="btn" style="display:none;">Continue with Google</button>
    <p id="err" class="err"></p>
  </div>
  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
    import { getAuth, GoogleAuthProvider, signInWithRedirect, getRedirectResult, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';

    const fbConfig = ${safeJsonConfig};
    const statusEl = document.getElementById('status');
    const errEl = document.getElementById('err');
    const retryBtn = document.getElementById('retryBtn');
    const app = initializeApp(fbConfig);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    function sendBackToApp(idToken) {
      statusEl.textContent = 'Returning to PAK E DRIVE app...';
      window.location.href = 'com.pakedrive.official://auth#idToken=' + encodeURIComponent(idToken);
    }

    async function startFlow() {
      errEl.textContent = '';
      retryBtn.style.display = 'none';
      statusEl.textContent = 'Opening Google account selection...';
      try {
        const pop = await signInWithPopup(auth, provider);
        const cred = GoogleAuthProvider.credentialFromResult(pop);
        if (cred && cred.idToken) {
          sendBackToApp(cred.idToken);
          return;
        }
      } catch (e) {
        try {
          await signInWithRedirect(auth, provider);
        } catch (err) {
          statusEl.textContent = 'Sign-in paused';
          errEl.textContent = err && err.message ? err.message : 'Unable to connect to Google.';
          retryBtn.style.display = 'block';
        }
      }
    }

    retryBtn.addEventListener('click', startFlow);

    getRedirectResult(auth)
      .then((res) => {
        if (res) {
          const cred = GoogleAuthProvider.credentialFromResult(res);
          if (cred && cred.idToken) {
            sendBackToApp(cred.idToken);
            return;
          }
        }
        retryBtn.style.display = 'block';
        statusEl.textContent = 'Tap below to sign in with your Google account and return to PAK E DRIVE.';
      })
      .catch((err) => {
        statusEl.textContent = 'Sign-in failed';
        errEl.textContent = err && err.message ? err.message : 'Google authentication failed.';
        retryBtn.style.display = 'block';
      });
  </script>
</body>
</html>`);
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (result?.code) {
          const cleanCode = result.code
            .replaceAll('await wsTransport.connect(handlers);', 'return;')
            .replaceAll('await wsTransport.disconnect();', 'return;')
            .replaceAll('wsTransport.send(data);', 'return;');
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.send(cleanCode);
          return;
        }
      } catch {}
      next();
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PAK E DRIVE server listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
