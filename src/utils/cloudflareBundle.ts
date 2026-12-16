import gaanaCoreRaw from '../api/gaanaCore.ts?raw';
import workerRaw from '../../cloudflare/src/worker.ts?raw';
import pagesFunctionRaw from '../../cloudflare/functions/api/[[route]].ts?raw';
import pagesIndexRaw from '../../cloudflare/functions/api/index.ts?raw';
import wranglerTomlRaw from '../../cloudflare/wrangler.toml?raw';
import wranglerWorkerTomlRaw from '../../cloudflare/wrangler.worker.toml?raw';
import publicIndexRaw from '../../cloudflare/public/index.html?raw';
import cfPackageJsonRaw from '../../cloudflare/package.json?raw';
import cfTsconfigRaw from '../../cloudflare/tsconfig.json?raw';
import cfReadmeRaw from '../../cloudflare/README.md?raw';
import { createZipBlob } from './zipBuilder';

export interface CloudflareFileItem {
  id: string;
  path: string;
  label: string;
  language: 'typescript' | 'toml' | 'json' | 'markdown' | 'html';
  summary: string;
  content: string;
}

export const CLOUDFLARE_FILES: CloudflareFileItem[] = [
  {
    id: 'pages',
    path: 'functions/api/[[route]].ts',
    label: 'Cloudflare Pages Function',
    language: 'typescript',
    summary: 'Catch-all Pages Function handling all /api/* routes with safe Edge Cache.',
    content: pagesFunctionRaw,
  },
  {
    id: 'pages-index',
    path: 'functions/api/index.ts',
    label: 'Pages /api Root Handler',
    language: 'typescript',
    summary: 'Routes /api directly to the catch-all Pages Function handler.',
    content: pagesIndexRaw,
  },
  {
    id: 'worker',
    path: 'src/worker.ts',
    label: 'Cloudflare Worker Entry',
    language: 'typescript',
    summary: 'Standalone Cloudflare Worker with Edge Cache API (caches.default) and CORS.',
    content: workerRaw,
  },
  {
    id: 'core',
    path: 'src/gaana.ts',
    label: 'Gaana API Core Engine',
    language: 'typescript',
    summary: 'Complete Web Fetch API engine for Charts, New Songs, Moods, Albums, Artists, Playlists, Radio, Podcasts, and Search.',
    content: gaanaCoreRaw,
  },
  {
    id: 'wrangler-pages',
    path: 'wrangler.toml',
    label: 'Pages Wrangler Config',
    language: 'toml',
    summary: 'Valid Cloudflare Pages wrangler.toml pointing to public/ without conflicting main.',
    content: wranglerTomlRaw,
  },
  {
    id: 'wrangler-worker',
    path: 'wrangler.worker.toml',
    label: 'Worker Wrangler Config',
    language: 'toml',
    summary: 'Dedicated Wrangler config for standalone Cloudflare Workers deployment.',
    content: wranglerWorkerTomlRaw,
  },
  {
    id: 'public-index',
    path: 'public/index.html',
    label: 'Pages Index Landing',
    language: 'html',
    summary: 'Static landing page with clickable /api/* links for Cloudflare Pages.',
    content: publicIndexRaw,
  },
  {
    id: 'package',
    path: 'package.json',
    label: 'Cloudflare Package',
    language: 'json',
    summary: 'Wrangler dev and deploy scripts for Pages and Workers.',
    content: cfPackageJsonRaw,
  },
  {
    id: 'tsconfig',
    path: 'tsconfig.json',
    label: 'TypeScript Config',
    language: 'json',
    summary: 'Strict ES2022 + WebWorker TypeScript configuration.',
    content: cfTsconfigRaw,
  },
  {
    id: 'readme',
    path: 'README.md',
    label: 'Deploy Guide & Routes',
    language: 'markdown',
    summary: 'Deployment commands and endpoint documentation.',
    content: cfReadmeRaw,
  },
];

export function downloadCloudflareZip() {
  const blob = createZipBlob(
    CLOUDFLARE_FILES.map((file) => ({
      path: file.path,
      content: file.content,
    }))
  );
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'gaana-cloudflare-api.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
