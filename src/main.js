import { Actor } from 'apify';
import { CheerioCrawler, Dataset, log } from 'crawlee';

import { boardFetchPlan, collectBoardJobs } from './boards.js';
import { classifyUrl, extractFromPage, hostKey, normalizeStartUrls, rememberJob, shouldFollow } from './extract.js';

function positiveLimit(value, fallback) {
  if (value === 0 || value === '0') return Infinity;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

await Actor.init();

try {
  const input = (await Actor.getInput()) ?? {};
  const startUrls = normalizeStartUrls(input.startUrls);
  if (!startUrls.length) throw new Error('Add at least one career page in Start URLs.');

  const maxRequestsPerCrawl = positiveLimit(input.maxRequestsPerCrawl, 5000);
  const maxDepth = Number.isFinite(Number(input.maxDepth)) ? Number(input.maxDepth) : 4;
  const maxJobs = positiveLimit(input.maxJobs, 50000);
  const jobUrlIncludes = Array.isArray(input.jobUrlIncludes) ? input.jobUrlIncludes.filter(Boolean) : [];
  const startHosts = new Set(startUrls.map((url) => hostKey(new URL(url).hostname)));
  const proxyConfiguration = input.proxyConfiguration
    ? await Actor.createProxyConfiguration(input.proxyConfiguration)
    : undefined;
  const options = { jobUrlIncludes };

  const seen = new Set();
  const seenBoards = new Set();
  const failedBoards = new Set();
  const fullBoards = new Set();
  let saved = 0;

  const crawler = new CheerioCrawler({
    ...(proxyConfiguration ? { proxyConfiguration } : {}),
    ...(Number.isFinite(maxRequestsPerCrawl) ? { maxRequestsPerCrawl } : {}),
    requestHandlerTimeoutSecs: 240,
    async requestHandler({ request, $, sendRequest }) {
      const pageUrl = request.loadedUrl || request.url;
      const depth = request.userData?.depth ?? 0;
      log.info(`Opened ${pageUrl}`);

      const { jobs, listings } = extractFromPage($, pageUrl, options);
      const found = new Map();
      for (const job of jobs) rememberJob(found, job.url, job.url, job.title, options);
      if (classifyUrl(pageUrl, options) === 'job') {
        const title = $('h1').first().text() || $('title').first().text();
        rememberJob(found, pageUrl, pageUrl, title, options);
      }

      const seeds = [pageUrl, ...listings, ...jobs.map((job) => job.url)];
      for (const seed of seeds) {
        if (saved >= maxJobs) break;
        const plan = boardFetchPlan(seed);
        if (!plan || seenBoards.has(plan.id) || failedBoards.has(plan.id)) continue;
        const result = await collectBoardJobs(sendRequest, seed, maxJobs - saved);
        if (!result) continue;
        if (result.jobs == null) {
          failedBoards.add(result.id);
          log.warning(`Could not read the job list for ${result.id}`);
          continue;
        }
        seenBoards.add(result.id);
        if (result.jobs.length) fullBoards.add(result.id);
        for (const job of result.jobs) rememberJob(found, job.url, job.url, job.title, options);
        log.info(`Board ${result.id} returned ${result.jobs.length} job links`);
        if (result.truncated) log.warning(`Job list for ${result.id} was longer than the crawl limit`);
      }

      for (const [url, title] of found) {
        if (seen.has(url) || saved >= maxJobs) continue;
        seen.add(url);
        saved += 1;
        await Dataset.pushData({
          url,
          title,
          sourceUrl: pageUrl,
        });
      }

      if (depth >= maxDepth || saved >= maxJobs) return;
      const next = listings.filter((url) => {
        if (!shouldFollow(url, startHosts)) return false;
        const plan = boardFetchPlan(url);
        return !(plan && fullBoards.has(plan.id));
      });
      if (!next.length) return;
      await enqueueLinks(next, depth);
    },
  });

  async function enqueueLinks(urls, depth) {
    await crawler.addRequests(urls.map((url) => ({ url, userData: { depth: depth + 1 } })));
  }

  await crawler.run(startUrls.map((url) => ({ url, userData: { depth: 0 } })));
  log.info(`Saved ${saved} job links`);
  await Actor.setValue('OUTPUT', { jobCount: saved });
  await Actor.exit();
} catch (error) {
  await Actor.fail(error instanceof Error ? error.message : String(error));
}
