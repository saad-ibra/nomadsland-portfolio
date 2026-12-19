import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import puppeteer from 'puppeteer';

const TARGET_URL = process.env.VERIFY_URL || process.argv[2] || null;
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '/tmp/nl_screenshots';

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

const SCENES = [
  { id: 'nomadshome', label: '01_nomadshome' },
  { id: 'village', label: '02_village' },
  { id: 'library', label: '03_library' },
  { id: 'lab', label: '04_lab' },
  { id: 'newsroom', label: '05_newsroom' },
  { id: 'musicroom', label: '06_musicroom' },
];

async function run() {
  let serverProc = null;
  let baseUrl = TARGET_URL;

  if (!baseUrl) {
    baseUrl = 'http://127.0.0.1:4173';
    serverProc = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
      stdio: 'ignore',
      detached: false,
    });
    await waitForServer(baseUrl);
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    // Verify main personal portfolio (/) desktop + Nomad's Land preview canvas + lazy images after scroll
    console.log(`Verifying main portfolio: ${baseUrl}/`);
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 900));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_portfolio_hero.png') });
    await page.evaluate(() => document.getElementById('nomadsland')?.scrollIntoView({ behavior: 'instant' }));
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_portfolio_nomadsland.png') });
    await page.evaluate(() => document.getElementById('relatrix')?.scrollIntoView({ behavior: 'instant' }));
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_portfolio_relatrix.png') });
    await page.evaluate(() => document.getElementById('blogs')?.scrollIntoView({ behavior: 'instant' }));
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_portfolio_blogs.png') });
    await page.evaluate(() => document.getElementById('activity')?.scrollIntoView({ behavior: 'instant' }));
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_portfolio_activity.png') });
    await page.evaluate(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'instant' }));
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_portfolio_contact.png') });

    const portfolioCheck = await page.evaluate(() => {
      const canvases = Array.from(document.querySelectorAll('canvas'));
      const imgs = Array.from(document.querySelectorAll('img'));
      const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
      return {
        hasNomadHeading: Boolean(document.getElementById('nomadsland-heading')),
        hasRelatrixHeading: Boolean(document.getElementById('relatrix-heading')),
        hasPlayCta: Boolean(document.querySelector('a[href="/nomadsland/"]')),
        canvasCount: canvases.length,
        brokenImgs,
      };
    });
    console.log('  portfolio metrics:', JSON.stringify(portfolioCheck));
    if (!portfolioCheck.hasNomadHeading || !portfolioCheck.hasRelatrixHeading || !portfolioCheck.hasPlayCta || portfolioCheck.brokenImgs.length > 0) {
      throw new Error(`Portfolio verification failed: ${JSON.stringify(portfolioCheck)}`);
    }

    // Capture the classic LoadingScreen while preloading Nomad's Land assets
    await page.goto(`${baseUrl}/nomadsland/?scene=nomadshome`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_loading.png') });

    for (const scene of SCENES) {
      const url = `${baseUrl}/nomadsland/?scene=${scene.id}`;
      console.log(`Verifying scene: ${scene.id} (${url})`);
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise((r) => setTimeout(r, 1750));

      // Confirm no unfinished loading/syncing placeholders remain after LoadingScreen exits
      const hasUnfinishedState = await page.evaluate(() => {
        const text = document.body.innerText || '';
        return text.includes('SYNCING…') || text.includes('Loading...');
      });
      if (hasUnfinishedState) {
        throw new Error(`Unfinished state visible in ${scene.id} after loading screen!`);
      }

      if (scene.id === 'nomadshome') {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_dialogue.png') });
      }

      // Dismiss intro dialogue cleanly with Escape (never triggers doors or interactions)
      await page.keyboard.press('Escape');
      await new Promise((r) => setTimeout(r, 300));
      // For scenes whose GOT IT button only uses Space when Escape doesn't close
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const dismiss = btns.find((b) => /GOT IT|ENTER LAB|GET TO WORK/i.test(b.textContent || ''));
        if (dismiss) dismiss.click();
      });
      await new Promise((r) => setTimeout(r, 500));

      // Verify canvases have painted non-empty pixels
      const metrics = await page.evaluate(() => {
        const canvases = Array.from(document.querySelectorAll('canvas'));
        const nonEmptyCanvases = canvases.filter((c) => {
          if (c.width === 0 || c.height === 0) return false;
          try {
            const ctx = c.getContext('2d');
            const data = ctx.getImageData(0, 0, Math.min(c.width, 64), Math.min(c.height, 64)).data;
            for (let i = 3; i < data.length; i += 4) {
              if (data[i] > 0) return true;
            }
          } catch {
            return true;
          }
          return false;
        });
        const imgs = Array.from(document.querySelectorAll('img'));
        const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
        return {
          canvasCount: canvases.length,
          nonEmptyCount: nonEmptyCanvases.length,
          imgCount: imgs.length,
          brokenImgs,
        };
      });

      console.log(`  metrics:`, JSON.stringify(metrics));
      if (metrics.brokenImgs.length > 0) {
        throw new Error(`Broken images in ${scene.id}: ${metrics.brokenImgs.join(', ')}`);
      }
      if (scene.id !== 'nomadshome' && metrics.nonEmptyCount === 0 && metrics.canvasCount > 0) {
        throw new Error(`Canvas did not paint in scene ${scene.id}`);
      }

      // Walk safely away from exit doors (musicroom exit is at row 0, others at south)
      const moveKey = scene.id === 'musicroom' ? 'ArrowDown' : 'ArrowUp';
      await page.keyboard.down(moveKey);
      await new Promise((r) => setTimeout(r, 250));
      await page.keyboard.up(moveKey);
      await new Promise((r) => setTimeout(r, 250));

      // Interactive smoke check: in nomadshome walk right/up to exit -> or click VILLAGE button
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${scene.label}.png`) });
    }

    // Verify secondary entrypoints (/blogs/, /contact/, /relatrix/)
    for (const sub of ['blogs/', 'contact/', 'relatrix/']) {
      await page.goto(`${baseUrl}/${sub}`, { waitUntil: 'networkidle2', timeout: 20000 });
      await new Promise((r) => setTimeout(r, 300));
    }

    // Verify live interactive transition from Nomadshome -> Village via button click
    await page.goto(`${baseUrl}/nomadsland/?scene=nomadshome`, { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1500));
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 300));
    const clickedVillage = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const v = btns.find((b) => b.textContent && b.textContent.includes('VILLAGE'));
      if (v) { v.click(); return true; }
      return false;
    });
    if (!clickedVillage) {
      throw new Error('Could not find VILLAGE navigation button inside NomadshomeScene');
    }
    await new Promise((r) => setTimeout(r, 1200));

    if (consoleErrors.length || pageErrors.length || failedRequests.length) {
      console.error('Errors found:');
      console.error({ consoleErrors, pageErrors, failedRequests });
      process.exitCode = 1;
    } else {
      console.log('ALL E2E CHECKS PASSED CLEANLY!');
    }
  } finally {
    await browser.close();
    if (serverProc) {
      serverProc.kill('SIGTERM');
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
