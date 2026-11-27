const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'gh_src',
  'lever-source',
  'source',
]);

const ATS_HOST = /(^|\.)(greenhouse\.io|lever\.co|ashbyhq\.com|myworkdayjobs\.com|smartrecruiters\.com|workable\.com|bamboohr\.com|icims\.com|jobvite\.com|rippling\.com|applytojob\.com|recruitee\.com|teamtailor\.com|breezy\.hr|comeet\.com|comeet\.co|pinpointhq\.com|eightfold\.ai|dayforcehcm\.com)$/i;

const JOB_RULES = [
  { host: /(^|\.)greenhouse\.io$/i, test: (url) => /\/jobs\/\d+/.test(url.pathname) },
  { host: /(^|\.)lever\.co$/i, test: (url) => /^\/[^/]+\/[0-9a-f]{8}-[0-9a-f-]{8,}/i.test(url.pathname) },
  { host: /(^|\.)ashbyhq\.com$/i, test: (url) => /^\/[^/]+\/[0-9a-f]{8}-[0-9a-f-]{8,}/i.test(url.pathname) },
  { host: /(^|\.)myworkdayjobs\.com$/i, test: (url) => /\/job\//i.test(url.pathname) },
  { host: /(^|\.)smartrecruiters\.com$/i, test: (url) => /\/\d{6,}(?:\/|$)/.test(url.pathname) },
  { host: /(^|\.)workable\.com$/i, test: (url) => /\/j\/[A-Za-z0-9]+/.test(url.pathname) },
  { host: /(^|\.)bamboohr\.com$/i, test: (url) => /\/careers\/\d+/.test(url.pathname) },
  { host: /(^|\.)icims\.com$/i, test: (url) => /\/jobs\/\d+/.test(url.pathname) },
  { host: /(^|\.)jobvite\.com$/i, test: (url) => /\/job\/[^/]+/i.test(url.pathname) },
  { host: /(^|\.)rippling\.com$/i, test: (url) => /\/jobs\/[0-9a-f]{8}-[0-9a-f-]{8,}/i.test(url.pathname) },
  { host: /(^|\.)applytojob\.com$/i, test: (url) => /\/apply\/[^/]+/i.test(url.pathname) },
  { host: /(^|\.)recruitee\.com$/i, test: (url) => /\/o\/[^/]+/i.test(url.pathname) },
  { host: /(^|\.)teamtailor\.com$/i, test: (url) => /\/jobs\/\d+/.test(url.pathname) },
  { host: /(^|\.)breezy\.hr$/i, test: (url) => /\/p\/[^/]+/i.test(url.pathname) },
  { host: /(^|\.)comeet\.(com|co)$/i, test: (url) => /\/jobs\/[^/]+\/[^/]+/i.test(url.pathname) },
  { host: /(^|\.)pinpointhq\.com$/i, test: (url) => /\/postings\/[^/]+/i.test(url.pathname) },
  { host: /(^|\.)eightfold\.ai$/i, test: (url) => /\/careers?\/job\/\d+/i.test(url.pathname) },
  { host: /oraclecloud\.com$/i, test: (url) => /\/job\//i.test(url.pathname) },
  { host: /(^|\.)successfactors\.(com|eu)$/i, test: (url) => /jobId=\d+/i.test(url.search) || /\/job\//i.test(url.pathname) },
  { host: /(^|\.)linkedin\.com$/i, test: (url) => /\/jobs\/view\//i.test(url.pathname) },
  { host: /(^|\.)indeed\.com$/i, test: (url) => /\/viewjob/i.test(url.pathname) || url.searchParams.has('jk') },
  { host: /(^|\.)glassdoor\.[a-z.]+$/i, test: (url) => /\/job-listing\//i.test(url.pathname) },
  { host: /(^|\.)wellfound\.com$/i, test: (url) => /\/jobs\/\d+/.test(url.pathname) },
];

const LISTING_SLUG = /^(search|page|pages|all|list|index|category|categories|department|departments|location|locations|team|teams)$/i;

export function hostKey(hostname) {
  return String(hostname || '').toLowerCase().replace(/^www\./, '');
}

export function isAtsHost(hostname) {
  return ATS_HOST.test(hostKey(hostname));
}

export function normalizeUrl(href, base) {
  let url;
  try {
    url = new URL(href, base);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith('utm_') || TRACKING_PARAMS.has(key.toLowerCase())) {
      url.searchParams.delete(key);
    }
  }
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1);
  return url.toString();
}

export function cleanTitle(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 180);
}

export function titleFromUrl(url) {
  try {
    const last = new URL(url).pathname.split('/').filter(Boolean).pop() || '';
    return cleanTitle(last.replace(/[-_]+/g, ' ').replace(/\.[a-z0-9]+$/i, ''));
  } catch {
    return '';
  }
}

function genericJob(url) {
  const path = url.pathname;
  const posting = path.match(/\/(?:jobs?|positions?|openings?|vacancies|opportunities)\/([^/]+)\/?$/i);
  if (posting && !LISTING_SLUG.test(posting[1]) && posting[1].length >= 2) return true;
  const career = path.match(/\/careers\/[^/]+\/([^/]+)\/?$/i);
  if (career && !LISTING_SLUG.test(career[1])) return true;
  return /[?&](?:jobId|job_id|gh_jid|pid)=\d+/i.test(url.search);
}

function listingPath(url) {
  const path = url.pathname.replace(/\/$/, '') || '/';
  if (/\/(careers?|jobs?|join-us|join|work-with-us|opportunities|openings|positions|vacancies)$/i.test(path)) return true;
  if (/job_board|embed\/job_board/i.test(path)) return true;
  if (/[?&](page|p)=\d+/i.test(url.search) && /job|career|opening|position/i.test(path)) return true;
  return false;
}

export function classifyUrl(urlString, options = {}) {
  let url;
  try {
    url = new URL(urlString);
  } catch {
    return 'skip';
  }
  const path = url.pathname;
  const host = url.hostname;
  if (/\.(pdf|zip|png|jpe?g|gif|svg|css|js|ico|mp4|webp)$/i.test(path)) return 'skip';
  if (/\/(login|sign-in|signin|privacy|terms|cookie|blog|news|about|contact|wp-content|wp-admin)(\/|$)/i.test(path)) return 'skip';
  if (/(^|\.)(facebook|instagram|twitter|youtube|tiktok)\.com$/i.test(host) || host === 'x.com') return 'skip';
  if (/(^|\.)linkedin\.com$/i.test(host) && !/\/jobs\/view\//i.test(path)) return 'skip';

  const includes = options.jobUrlIncludes || [];
  if (includes.some((snippet) => snippet && urlString.toLowerCase().includes(String(snippet).toLowerCase()))) return 'job';

  for (const rule of JOB_RULES) {
    if (rule.host.test(host) && rule.test(url)) return 'job';
  }
  if (genericJob(url)) return 'job';
  if (isAtsHost(host) || listingPath(url)) return 'listing';
  return 'skip';
}

export function normalizeStartUrls(value) {
  const list = Array.isArray(value) ? value : [];
  const urls = [];
  for (const item of list) {
    const raw = typeof item === 'string' ? item : item?.url;
    const url = raw ? normalizeUrl(raw, raw) : null;
    if (url) urls.push(url);
  }
  return [...new Set(urls)];
}

function remember(map, url, title) {
  const cleaned = cleanTitle(title) || titleFromUrl(url);
  const current = map.get(url);
  if (!current || cleaned.length > current.length) map.set(url, cleaned);
}

function addLink(jobs, listings, href, base, title, options) {
  const url = normalizeUrl(href, base);
  if (!url) return;
  const kind = classifyUrl(url, options);
  if (kind === 'job') remember(jobs, url, title);
  else if (kind === 'listing') listings.add(url);
}

function readJobPostings(value, jobs, base, options) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) readJobPostings(item, jobs, base, options);
    return;
  }
  const type = value['@type'];
  const types = (Array.isArray(type) ? type : [type]).map((item) => String(item || '').toLowerCase());
  if (types.includes('jobposting')) {
    const link = typeof value.url === 'string' ? value.url : value.sameAs;
    if (typeof link === 'string') addLink(jobs, new Set(), link, base, value.title, options);
  }
  if (value['@graph']) readJobPostings(value['@graph'], jobs, base, options);
}

export function extractFromPage($, pageUrl, options = {}) {
  const jobs = new Map();
  const listings = new Set();

  $('a[href], area[href]').each((_, el) => {
    addLink(jobs, listings, $(el).attr('href'), pageUrl, $(el).text(), options);
  });
  $('iframe[src]').each((_, el) => {
    addLink(jobs, listings, $(el).attr('src'), pageUrl, '', options);
  });
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      readJobPostings(JSON.parse($(el).text()), jobs, pageUrl, options);
    } catch {
      // A page can contain JSON-LD the parser does not understand.
    }
  });

  return {
    jobs: [...jobs.entries()].map(([url, title]) => ({ url, title })),
    listings: [...listings],
  };
}

export function shouldFollow(url, startHosts) {
  if (classifyUrl(url) !== 'listing') return false;
  try {
    const key = hostKey(new URL(url).hostname);
    return startHosts.has(key) || isAtsHost(key);
  } catch {
    return false;
  }
}
