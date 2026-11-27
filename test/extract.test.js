import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from 'cheerio';

import { classifyUrl, extractFromPage, normalizeUrl } from '../src/extract.js';

test('keeps a Greenhouse job and follows the board', () => {
  assert.equal(classifyUrl('https://job-boards.greenhouse.io/memx/jobs/5494567008'), 'job');
  assert.equal(classifyUrl('https://job-boards.greenhouse.io/memx'), 'listing');
  assert.equal(
    normalizeUrl('https://job-boards.greenhouse.io/memx/jobs/5494567008/?utm_source=board&gh_src=abc', 'https://example.com'),
    'https://job-boards.greenhouse.io/memx/jobs/5494567008',
  );
});

test('recognizes other applicant tracking links', () => {
  assert.equal(classifyUrl('https://jobs.lever.co/example/123e4567-e89b-12d3-a456-426614174000'), 'job');
  assert.equal(classifyUrl('https://jobs.lever.co/example'), 'listing');
  assert.equal(classifyUrl('https://jobs.ashbyhq.com/example/123e4567-e89b-12d3-a456-426614174000'), 'job');
  assert.equal(classifyUrl('https://example.myworkdayjobs.com/en-US/careers/job/London/Engineer_R-100'), 'job');
  assert.equal(classifyUrl('https://ats.rippling.com/limble/jobs/5d0641b0-5d36-4f3c-b34d-466bf2f935b4/apply'), 'job');
  assert.equal(classifyUrl('https://example.applytojob.com/apply/engineering'), 'job');
});

test('reads job links, a board iframe, and JSON-LD from one page', () => {
  const $ = load(`
    <a href="/jobs/platform-engineer">Platform Engineer</a>
    <a href="/careers">All jobs</a>
    <a href="/privacy">Privacy</a>
    <a href="https://jobs.lever.co/example/123e4567-e89b-12d3-a456-426614174000?utm_source=site">Backend Engineer</a>
    <iframe src="https://job-boards.greenhouse.io/memx"></iframe>
    <script type="application/ld+json">
      {"@type":"JobPosting","title":"Data Scientist","url":"https://example.com/jobs/data-scientist"}
    </script>
  `);

  const { jobs, listings } = extractFromPage($, 'https://example.com/careers');
  const urls = jobs.map((job) => job.url);
  assert.ok(urls.includes('https://example.com/jobs/platform-engineer'));
  assert.ok(urls.includes('https://jobs.lever.co/example/123e4567-e89b-12d3-a456-426614174000'));
  assert.ok(urls.includes('https://example.com/jobs/data-scientist'));
  assert.equal(jobs.find((job) => job.url.endsWith('/data-scientist')).title, 'Data Scientist');
  assert.ok(listings.includes('https://example.com/careers'));
  assert.ok(listings.includes('https://job-boards.greenhouse.io/memx'));
  assert.equal(urls.some((url) => url.includes('/privacy')), false);
});

test('uses an extra snippet for a custom career site', () => {
  assert.equal(classifyUrl('https://example.com/open-roles/staff-designer', { jobUrlIncludes: ['/open-roles/'] }), 'job');
  assert.equal(classifyUrl('https://example.com/open-roles/staff-designer'), 'skip');
});
