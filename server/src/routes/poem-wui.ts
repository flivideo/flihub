// FR-144: POEM WUI workflow intake
import express from 'express';
import path from 'path';
import fs from 'fs-extra';
import type { Config } from '../../../shared/types.js';
import { expandPath } from '../utils/pathUtils.js';
import { findAllSrts, loadBrandConfig, buildFliHubChapters, firstWords, BUNDLED_BRAND_CONFIG } from '../utils/poemWuiUtils.js';
import { env } from '../config/env.js';
import {
  BrandWriteRefusedError,
  ChangedElsewhereError,
  managedBrandConfigFile,
  managedPublishVersion,
  readManagedPublish,
  writeManagedPublish,
  blocksLeftOut,
  MissingBlocksError,
} from '../utils/managedBrandConfig.js';

export { firstWords };

// Read .awb.json metadata from project root
async function readAwbJson(projectDir: string): Promise<{
  exists: boolean;
  savedAt: string | null;
  currentStepId: string | null;
  sizeKb: number | null;
  fullPath: string;
}> {
  const fullPath = path.join(projectDir, '.awb.json');
  try {
    const [stat, raw] = await Promise.all([fs.stat(fullPath), fs.readFile(fullPath, 'utf-8')]);
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      exists: true,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
      currentStepId: typeof parsed.currentStepId === 'string' ? parsed.currentStepId : null,
      sizeKb: Math.round(stat.size / 1024),
      fullPath,
    };
  } catch {
    return { exists: false, savedAt: null, currentStepId: null, sizeKb: null, fullPath };
  }
}

export function createPoemWuiRoutes(getConfig: () => Config) {
  const router = express.Router();

  // GET /api/poem-wui/status — find SRT, return stripped text + metadata
  router.get('/status', async (req, res) => {
    try {
      const config = getConfig();
      if (!config.projectDirectory) {
        return res.json({ success: false, error: 'No project selected' });
      }

      const projectDir = expandPath(config.projectDirectory);
      const projectFolder = path.basename(projectDir);

      const [srtInfo, brandConfig, awbJson, fliHubChapters] = await Promise.all([
        findAllSrts(projectDir),
        loadBrandConfig(config.brandConfigPath),
        readAwbJson(projectDir),
        buildFliHubChapters(projectDir),
      ]);

      if (!srtInfo) {
        return res.json({
          success: true,
          projectFolder,
          transcriptFound: false,
          srtFile: null,
          srtFiles: [],
          transcript: null,
          brandConfigFound: brandConfig.found,
          brandConfigPath: brandConfig.path,
          awbJson,
        });
      }

      res.json({
        success: true,
        projectFolder,
        transcriptFound: true,
        srtFile: srtInfo.names.length === 1 ? srtInfo.names[0] : `${srtInfo.names.length} files`,
        srtFiles: srtInfo.names,
        transcript: srtInfo.transcript,
        srtRaw: srtInfo.rawContent,
        brandConfigFound: brandConfig.found,
        brandConfigPath: brandConfig.path,
        brandConfig: brandConfig.data,
        fliHubChapters,
        awbJson,
      });
    } catch (error) {
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // POST /api/poem-wui/send — send transcript to POEM WUI
  router.post('/send', async (req, res) => {
    try {
      const config = getConfig();
      if (!config.projectDirectory) {
        return res.json({ ok: false, error: 'No project selected' });
      }

      const projectDir = expandPath(config.projectDirectory);
      const projectFolder = path.basename(projectDir);
      const poemWuiUrl = config.poemWuiUrl || 'http://localhost:5041';

      const [srtInfo, brandConfig, fliHubChapters] = await Promise.all([
        findAllSrts(projectDir),
        loadBrandConfig(config.brandConfigPath),
        buildFliHubChapters(projectDir),
      ]);

      if (!srtInfo) {
        return res.json({ ok: false, error: 'No SRT file found to use as transcript' });
      }

      const payload = {
        workflowId: 'youtube-launch-optimizer',
        store: {
          projectFolder,
          transcript: srtInfo.transcript,
          fliHubChapters,
          srtContent: srtInfo.rawContent,
          brandConfig: brandConfig.data,
        },
      };

      console.log(`[AWB] Sending to ${poemWuiUrl}/api/workflow/intake`);

      let poemRes: Response;
      try {
        poemRes = await fetch(`${poemWuiUrl}/api/workflow/intake`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        const portMatch = poemWuiUrl.match(/:(\d+)/);
        const port = portMatch ? portMatch[1] : '5041';
        return res.json({ ok: false, error: `AWB not reachable — is it running on port ${port}?` });
      }

      const poemBody = await poemRes.json().catch(() => ({})) as { ok?: boolean; error?: string };
      if (poemBody.ok === false) {
        return res.json({ ok: false, error: `POEM WUI returned: ${poemBody.error || 'unknown error'}` });
      }

      const successBody: { ok: boolean; brandConfigError?: string } = { ok: true };
      if (brandConfig.error) {
        successBody.brandConfigError = brandConfig.error;
      }
      res.json(successBody);
    } catch (error) {
      res.status(500).json({ ok: false, error: String(error) });
    }
  });

  // POST /api/poem-wui/send-ylo — send transcript to YouTube Launch Optimizer (Supabase inbox)
  router.post('/send-ylo', async (req, res) => {
    try {
      const config = getConfig();
      if (!config.projectDirectory) {
        return res.json({ ok: false, error: 'No project selected' });
      }

      const bearerToken = env.YLO_BEARER_TOKEN;
      const inboxUrl = env.YLO_INBOX_URL || 'https://bcvqgfcupsagpzloulee.supabase.co/functions/v1/inbox';

      if (!bearerToken) {
        return res.json({ ok: false, error: 'YLO_BEARER_TOKEN is not set in server .env' });
      }

      const projectDir = expandPath(config.projectDirectory);
      const projectFolder = path.basename(projectDir);

      const [srtInfo, fliHubChapters] = await Promise.all([
        findAllSrts(projectDir),
        buildFliHubChapters(projectDir),
      ]);

      if (!srtInfo) {
        return res.json({ ok: false, error: 'No SRT file found to use as transcript' });
      }

      const payload = {
        store: {
          projectFolder,
          transcript: srtInfo.transcript,
          srtContent: srtInfo.rawContent,
          fliHubChapters,
        },
      };

      console.log(`[YLO] Sending to ${inboxUrl}`);

      let yloRes: Response;
      try {
        yloRes = await fetch(inboxUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${bearerToken}`,
          },
          body: JSON.stringify(payload),
        });
      } catch {
        return res.json({ ok: false, error: 'YouTube Launch Optimizer not reachable — check YLO_INBOX_URL' });
      }

      const yloBody = await yloRes.json().catch(() => ({})) as Record<string, unknown>;
      if (yloBody.success === false) {
        return res.json({ ok: false, error: String(yloBody.error || 'YLO returned an error') });
      }

      res.json({ ok: true, result: yloBody });
    } catch (error) {
      res.status(500).json({ ok: false, error: String(error) });
    }
  });

  // POST /api/poem-wui/resume — load saved .awb.json back into AWB and open browser
  router.post('/resume', async (req, res) => {
    try {
      const config = getConfig();
      if (!config.projectDirectory) {
        return res.json({ ok: false, error: 'No project selected' });
      }

      const projectDir = expandPath(config.projectDirectory);
      const awbJsonPath = path.join(projectDir, '.awb.json');

      let awbJson: Record<string, unknown>;
      try {
        const raw = await fs.readFile(awbJsonPath, 'utf-8');
        awbJson = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return res.json({ ok: false, error: '.awb.json not found in project directory' });
      }

      const poemWuiUrl = config.poemWuiUrl || 'http://localhost:5041';

      try {
        await fetch(`${poemWuiUrl}/api/workflow/intake`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(awbJson),
        });
      } catch {
        const portMatch = poemWuiUrl.match(/:(\d+)/);
        const port = portMatch ? portMatch[1] : '5041';
        return res.json({ ok: false, error: `AWB not reachable — is it running on port ${port}?` });
      }

      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ ok: false, error: String(error) });
    }
  });

  // GET /api/poem-wui/brand-config — return raw brand-config.json for editing
  router.get('/brand-config', async (req, res) => {
    try {
      const config = getConfig();
      if (!config.brandConfigPath) {
        const managed = await managedBrandConfigFile().catch(() => null);
        // The version is taken BEFORE the read: if the file moves in between, the POST is refused, never lost.
        const version = managed ? await managedPublishVersion(managed) : null;
        const publish = managed ? await readManagedPublish(managed) : null;
        if (managed && publish) {
          return res.json({ success: true, data: publish, path: managed, managed: true, version });
        }
      }
      const candidates = config.brandConfigPath
        ? [config.brandConfigPath, BUNDLED_BRAND_CONFIG]
        : [BUNDLED_BRAND_CONFIG];
      for (const p of candidates) {
        try {
          const raw = await fs.readFile(p, 'utf-8');
          return res.json({ success: true, data: JSON.parse(raw), path: p });
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
        }
      }
      res.json({ success: false, error: 'Brand config file not found' });
    } catch (error) {
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // POST /api/poem-wui/brand-config — write updated brand-config.json
  router.post('/brand-config', async (req, res) => {
    try {
      const config = getConfig();
      if (!config.brandConfigPath) {
        // The managed home wins: edits land in the brand's fli.brand.json `publish` block, other fields kept.
        // Optimistic concurrency (W8): the client sends back the `version` it loaded (header `x-brand-config-version`);
        // a file changed since — FliStudio applied a publish change — is refused 409, never overwritten.
        const managed = await managedBrandConfigFile().catch(() => null);
        if (managed && (await readManagedPublish(managed))) {
          const expected = req.get('x-brand-config-version');
          if (!expected) {
            return res.status(428).json({
              success: false,
              code: 'version-required',
              error: 'Send back the brand config version you loaded (x-brand-config-version); reload and save again.',
            });
          }
          try {
            const version = await writeManagedPublish(managed, req.body, expected);
            return res.json({ success: true, path: managed, managed: true, version });
          } catch (err) {
            if (err instanceof ChangedElsewhereError) {
              return res.status(409).json({ success: false, code: err.code, error: 'Changed in another app — reload' });
            }
            if (err instanceof MissingBlocksError) {
              return res.status(400).json({ success: false, code: 'missing-blocks', error: err.message });
            }
            if (err instanceof BrandWriteRefusedError) {
              const status = err.reason === 'busy' ? 503 : err.reason === 'invalid-input' ? 400 : 500;
              return res.status(status).json({ success: false, code: err.reason, error: err.message });
            }
            throw err;
          }
        }
      }
      const targetPath = config.brandConfigPath || BUNDLED_BRAND_CONFIG;
      // Read what is saved first. A file that cannot be read is never overwritten: the error answers 500.
      const raw = await fs.readFile(targetPath, 'utf-8').catch((err: NodeJS.ErrnoException) => {
        if (err.code === 'ENOENT') return '';
        throw err;
      });
      const left = blocksLeftOut(raw.trim() ? JSON.parse(raw) : null, req.body);
      if (left.length) {
        const { message } = new MissingBlocksError(left);
        return res.status(400).json({ success: false, code: 'missing-blocks', error: message });
      }
      await fs.writeFile(targetPath, JSON.stringify(req.body, null, 2), 'utf-8');
      res.json({ success: true, path: targetPath });
    } catch (error) {
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // GET /api/poem-wui/chapter-data — chapter list with firstWords from raw transcripts
  router.get('/chapter-data', async (req, res) => {
    try {
      const config = getConfig();
      if (!config.projectDirectory) {
        return res.json({ success: false, error: 'No project selected' });
      }

      const projectDir = expandPath(config.projectDirectory);
      const chapters = await buildFliHubChapters(projectDir);
      res.json({ success: true, chapters });
    } catch (error) {
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  return router;
}
