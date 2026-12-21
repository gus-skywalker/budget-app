import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const playwrightModule = process.env.PLAYWRIGHT_MODULE || 'playwright';
const { chromium } = await import(playwrightModule);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourceDir = path.join(rootDir, 'marketing-videos');
const outputDir = path.join(sourceDir, 'post-produced');

const renderWidth = Number(process.env.COBUDGET_POST_WIDTH || 1920);
const renderHeight = Number(process.env.COBUDGET_POST_HEIGHT || 1080);

const videos = [
  {
    input: 'cobudget-video-1-criar-cenario-pt.webm',
    output: 'cobudget-video-1-criar-cenario-pt-master.webm',
    overlay: 'Crie um cenário em segundos',
    zoomStart: 1.06,
    zoomEnd: 1.14,
  },
  {
    input: 'cobudget-video-2-decisao-colaborativa-pt.webm',
    output: 'cobudget-video-2-decisao-colaborativa-pt-master.webm',
    overlay: 'Decida junto com o time',
    zoomStart: 1.07,
    zoomEnd: 1.13,
  },
  {
    input: 'cobudget-video-3-impacto-futuro-pt.webm',
    output: 'cobudget-video-3-impacto-futuro-pt-master.webm',
    overlay: 'Veja impacto antes de agir',
    zoomStart: 1.07,
    zoomEnd: 1.15,
  },
];

await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'],
});

try {
  const page = await browser.newPage();

  for (const item of videos) {
    const inputPath = path.join(sourceDir, item.input);
    const outputPath = path.join(outputDir, item.output);
    const source = await fs.readFile(inputPath);
    const dataUrl = `data:video/webm;base64,${source.toString('base64')}`;

    console.log(`Post-producing ${item.input}...`);

    const result = await page.evaluate(
      async ({ dataUrl, renderWidth, renderHeight, item }) => {
        const loadVideo = () =>
          new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.src = dataUrl;
            video.muted = true;
            video.playsInline = true;
            video.preload = 'auto';
            video.onloadedmetadata = () => resolve(video);
            video.onerror = () => reject(new Error('Could not load source video'));
            document.body.appendChild(video);
          });

        const waitForStop = (recorder) =>
          new Promise((resolve) => {
            recorder.onstop = resolve;
          });

        const video = await loadVideo();
        const duration = Math.max(0.1, video.duration || 8);
        const trimStart = Math.min(0.18, duration * 0.025);
        const trimEnd = Math.min(0.2, duration * 0.025);
        const playableDuration = Math.max(0.1, duration - trimStart - trimEnd);

        const canvas = document.createElement('canvas');
        canvas.width = renderWidth;
        canvas.height = renderHeight;
        const ctx = canvas.getContext('2d', { alpha: false });
        const stream = canvas.captureStream(60);
        const chunks = [];
        const recorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp9',
          videoBitsPerSecond: 9_000_000,
        });
        recorder.ondataavailable = (event) => {
          if (event.data.size) chunks.push(event.data);
        };

        const sourceAspect = video.videoWidth / video.videoHeight;
        const targetAspect = renderWidth / renderHeight;
        let cropWidth = video.videoWidth;
        let cropHeight = video.videoHeight;
        let cropX = 0;
        let cropY = 0;
        if (sourceAspect > targetAspect) {
          cropWidth = video.videoHeight * targetAspect;
          cropX = (video.videoWidth - cropWidth) / 2;
        } else {
          cropHeight = video.videoWidth / targetAspect;
          cropY = (video.videoHeight - cropHeight) / 2;
        }

        const drawOverlay = (progress, elapsed) => {
          const fadeIn = Math.min(1, elapsed / 0.35);
          const fadeOut = elapsed > playableDuration - 0.8 ? Math.max(0, (playableDuration - elapsed) / 0.8) : 1;
          const alpha = Math.min(fadeIn, fadeOut);
          const boxX = 64;
          const boxY = renderHeight - 178;
          const boxW = 620;
          const boxH = 86;
          const radius = 18;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
          ctx.shadowBlur = 26;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = 'rgba(11, 18, 32, 0.78)';
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, radius);
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
          ctx.lineWidth = 1;
          ctx.stroke();

          const accentW = 5;
          ctx.fillStyle = '#2ed3b7';
          ctx.beginPath();
          ctx.roundRect(boxX + 22, boxY + 22, accentW, boxH - 44, 4);
          ctx.fill();

          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 38px Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.overlay, boxX + 50, boxY + boxH / 2 + 2);
          ctx.restore();
        };

        const renderFrame = () => {
          const elapsed = Math.max(0, video.currentTime - trimStart);
          const progress = Math.min(1, elapsed / playableDuration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const zoom = item.zoomStart + (item.zoomEnd - item.zoomStart) * eased;
          const sw = cropWidth / zoom;
          const sh = cropHeight / zoom;
          const sx = cropX + (cropWidth - sw) * (0.52 + 0.05 * Math.sin(progress * Math.PI)) / 2;
          const sy = cropY + (cropHeight - sh) * 0.52;

          ctx.fillStyle = '#070b14';
          ctx.fillRect(0, 0, renderWidth, renderHeight);
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, renderWidth, renderHeight);

          const vignette = ctx.createRadialGradient(
            renderWidth / 2,
            renderHeight / 2,
            renderWidth * 0.2,
            renderWidth / 2,
            renderHeight / 2,
            renderWidth * 0.72
          );
          vignette.addColorStop(0, 'rgba(0,0,0,0)');
          vignette.addColorStop(1, 'rgba(0,0,0,0.24)');
          ctx.fillStyle = vignette;
          ctx.fillRect(0, 0, renderWidth, renderHeight);

          drawOverlay(progress, elapsed);
        };

        await new Promise((resolve) => {
          video.currentTime = trimStart;
          video.onseeked = resolve;
        });

        recorder.start(100);
        await video.play();

        const stopped = waitForStop(recorder);
        await new Promise((resolve) => {
          const tick = () => {
            renderFrame();
            if (video.currentTime >= duration - trimEnd || video.ended) {
              video.pause();
              recorder.stop();
              resolve();
              return;
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        await stopped;

        const blob = new Blob(chunks, { type: 'video/webm' });
        const buffer = await blob.arrayBuffer();
        video.remove();
        return {
          duration,
          bytes: Array.from(new Uint8Array(buffer)),
        };
      },
      { dataUrl, renderWidth, renderHeight, item }
    );

    await fs.writeFile(outputPath, Buffer.from(result.bytes));
    console.log(`Saved ${outputPath} (${(result.duration).toFixed(2)}s source)`);
  }
} finally {
  await browser.close();
}
