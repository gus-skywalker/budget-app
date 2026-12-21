import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourceDir = path.join(rootDir, 'marketing-videos');
const outputDir = path.join(rootDir, 'marketing-videos', 'linkedin-optimized');
const textDir = path.join(outputDir, '.text');
const ffmpeg =
  process.env.FFMPEG_BIN ||
  '/Users/guga/.npm/_npx/e29bafa5b3e842bc/node_modules/ffmpeg-static/ffmpeg';
const fontFile = '/System/Library/Fonts/Helvetica.ttc';

const videos = [
  {
    input: 'cobudget-video-1-criar-cenario-pt.webm',
    output: '01-crie-cenario-linkedin-4x5.mp4',
    thumbnail: '01-crie-cenario-linkedin-thumb.jpg',
    headline: 'Crie um cenário\nem segundos',
    thumbnailAt: '00:00:05',
  },
  {
    input: 'cobudget-video-2-decisao-colaborativa-pt.webm',
    output: '02-decida-com-time-linkedin-4x5.mp4',
    thumbnail: '02-decida-com-time-linkedin-thumb.jpg',
    headline: 'Decida com\ncontexto',
    thumbnailAt: '00:00:08',
  },
  {
    input: 'cobudget-video-3-impacto-futuro-pt.webm',
    output: '03-veja-impacto-linkedin-4x5.mp4',
    thumbnail: '03-veja-impacto-linkedin-thumb.jpg',
    headline: 'Veja o impacto\nantes de decidir',
    thumbnailAt: '00:00:08',
  },
];

await fs.mkdir(outputDir, { recursive: true });
await fs.mkdir(textDir, { recursive: true });

function filterFor(textFile) {
  const stageHeight = 920;
  const stageY = 300;

  return [
    '[0:v]split=2[bgsrc][fgsrc]',
    '[bgsrc]scale=1080:1350:force_original_aspect_ratio=increase,crop=1080:1350,boxblur=26:2,eq=brightness=-0.36:saturation=1.08[bg]',
    `[fgsrc]scale=-1:${stageHeight},crop=1080:${stageHeight}:(iw-1080)/2:0[fg]`,
    '[bg]drawbox=x=0:y=0:w=1080:h=240:color=0x07111fd9:t=fill[base]',
    `[base][fg]overlay=0:${stageY}[stage]`,
    `[stage]drawbox=x=0:y=${stageY}:w=1080:h=${stageHeight}:color=0xffffff24:t=2[framed]`,
    `[framed]drawbox=x=54:y=58:w=8:h=120:color=0x2ed3b7ff:t=fill,drawtext=fontfile=${fontFile}:textfile=${textFile}:x=82:y=52:fontsize=58:fontcolor=white:line_spacing=8:shadowcolor=0x00000099:shadowx=0:shadowy=6,drawtext=fontfile=${fontFile}:text='CoBudget':x=54:y=1230:fontsize=34:fontcolor=0xffffffcc,format=yuv420p[out]`,
  ].join(';');
}

function runFfmpeg(args) {
  const result = spawnSync(ffmpeg, args, {
    cwd: rootDir,
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    throw new Error(`ffmpeg failed with exit code ${result.status}`);
  }
}

for (const item of videos) {
  const input = path.join(sourceDir, item.input);
  const output = path.join(outputDir, item.output);
  const thumbnail = path.join(outputDir, item.thumbnail);
  const textFile = path.join(textDir, `${path.parse(item.output).name}.txt`);
  await fs.writeFile(textFile, item.headline);

  const filter = filterFor(textFile);
  console.log(`Rendering ${item.output}...`);
  runFfmpeg([
    '-y',
    '-i',
    input,
    '-filter_complex',
    filter,
    '-map',
    '[out]',
    '-an',
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-pix_fmt',
    'yuv420p',
    '-r',
    '30',
    '-crf',
    '20',
    '-preset',
    'medium',
    '-movflags',
    '+faststart',
    output,
  ]);

  console.log(`Rendering ${item.thumbnail}...`);
  runFfmpeg([
    '-y',
    '-ss',
    item.thumbnailAt,
    '-i',
    input,
    '-filter_complex',
    filter,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    '-q:v',
    '2',
    thumbnail,
  ]);
}

await fs.writeFile(
  path.join(outputDir, 'README.md'),
  `# CoBudget LinkedIn Optimized Videos

Versoes 4:5 otimizadas para LinkedIn feed, em 1080x1350.

## Videos

- 01-crie-cenario-linkedin-4x5.mp4
- 02-decida-com-time-linkedin-4x5.mp4
- 03-veja-impacto-linkedin-4x5.mp4

## Thumbnails

- 01-crie-cenario-linkedin-thumb.jpg
- 02-decida-com-time-linkedin-thumb.jpg
- 03-veja-impacto-linkedin-thumb.jpg

Essas versoes usam fundo preenchido, produto maior no centro e headline grande no topo.
`
);

console.log(`Done: ${outputDir}`);
