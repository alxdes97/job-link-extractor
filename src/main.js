import { Actor } from 'apify';
import { CheerioCrawler, Dataset, log } from 'crawlee';

import { classifyUrl, extractFromPage, hostKey, normalizeStartUrls, shouldFollow } from './extract.js';

await Actor.init();

try {
  const input = (await Actor.getInput()) ?? {};
  const startUrls = normalizeStartUrls(input.startUrls);
  if (!startUrls.length) throw new Error('Add at least one career page in Start URLs.');

  const maxRequestsPerCrawl = Number(input.maxRequestsPerCrawl) || 100;
  const maxDepth = Number.isFinite(Number(input.maxDepth)) ? Number(input.maxDepth) : 2;
  const maxJobs = Number(input.maxJobs) || 1000;
  const jobUrlIncludes = Array.isArray(input.jobUrlIncludes) ? input.jobUrlIncludes.filter(Boolean) : [];
  const startHosts = new Set(startUrls.map((url) => hostKey(new URL(url).hostname)));
  const proxyConfiguration = input.proxyConfiguration
    ? await Actor.createProxyConfiguration(input.proxyConfiguration)
    : undefined;

  const seen = new Set();
  let saved = 0;

  const crawler = new CheerioCrawler({
    ...(proxyConfiguration ? { proxyConfiguration } : {}),
    maxRequestsPerCrawl,
    requestHandlerTimeoutSecs: 60,
    async requestHandler({ request, $, enqueueLinks }) {
      const pageUrl = request.loadedUrl || request.url;
      const depth = request.userData?.depth ?? 0;
      log.info(`Opened ${pageUrl}`);

      const { jobs, listings } = extractFromPage($, pageUrl, { jobUrlIncludes });
      if (classifyUrl(pageUrl, { jobUrlIncludes }) === 'job') {
        const title = $('h1').first().text() || $('title').first().text();
        jobs.unshift({ url: pageUrl, title });
      }

      for (const job of jobs) {
        if (seen.has(job.url) || saved >= maxJobs) continue;
        seen.add(job.url);
        saved += 1;
        await Dataset.pushData({
          url: job.url,
          title: job.title,
          sourceUrl: pageUrl,
        });
      }

      if (depth >= maxDepth || saved >= maxJobs) return;
      const next = listings.filter((url) => shouldFollow(url, startHosts)).slice(0, 100);
      if (!next.length) return;
      await enqueueLinks({
        urls: next,
        strategy: 'all',
        userData: { depth: depth + 1 },
      });
    },
  });

  await crawler.run(startUrls.map((url) => ({ url, userData: { depth: 0 } })));
  log.info(`Saved ${saved} job links`);
  await Actor.setValue('OUTPUT', { jobCount: saved });
  await Actor.exit();
} catch (error) {
  await Actor.fail(error instanceof Error ? error.message : String(error));
}
