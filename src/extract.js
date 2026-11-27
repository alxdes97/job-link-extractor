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
  'sourceid',
  'jr_id',
  'jobsite',
  'src',
  'trid',
  'igbtracker',
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
  'ref',
  'embed',
  '_ga',
  '_gl',
  'yclid',
  'msclkid',
]);

const ATS_SUFFIXES = [
  'greenhouse\\.io',
  'grnh\\.se',
  'lever\\.co',
  'ashbyhq\\.com',
  'myworkdayjobs\\.com',
  'smartrecruiters\\.com',
  'workable\\.com',
  'bamboohr\\.com',
  'icims\\.com',
  'jobvite\\.com',
  'rippling\\.com',
  'rippling-ats\\.com',
  'applytojob\\.com',
  'recruitee\\.com',
  'teamtailor\\.com',
  'breezy\\.hr',
  'comeet\\.com',
  'comeet\\.co',
  'pinpointhq\\.com',
  'eightfold\\.ai',
  'dayforcehcm\\.com',
  'gem\\.com',
  'dover\\.com',
  'gusto\\.com',
  'paylocity\\.com',
  'paycomonline\\.net',
  'adp\\.com',
  'personio\\.(com|de)',
  'zohorecruit\\.(com|in)',
  'catsone\\.com',
  'recruiterflow\\.com',
  'jobdiva\\.com',
  'ultipro\\.com',
  'saashr\\.com',
  'recruitingbypaycor\\.com',
  'careerplug\\.com',
  'hiringthing\\.com',
  'isolvedhire\\.com',
  'oraclecloud\\.com',
  'kula\\.ai',
  'avature\\.net',
  'phenompro\\.com',
  'hibob\\.com',
  'jibeapply\\.com',
  'appone\\.com',
  'trinethire\\.com',
  'loxo\\.co',
  'betterteam\\.com',
  'successfactors\\.(com|eu)',
];

const ATS_HOST = new RegExp(`(^|\\.)(${ATS_SUFFIXES.join('|')})$`, 'i');

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

const JOB_RULES = [
  { host: /(^|\.)greenhouse\.io$/i, test: (url) => /\/jobs\/\d+/.test(url.pathname) || (/\/embed\/job_app$/i.test(url.pathname) && /^\d{4,}$/.test(param(url, 'token'))) },
  { host: /(^|\.)lever\.co$/i, test: (url) => UUID.test(url.pathname) },
  { host: /(^|\.)ashbyhq\.com$/i, test: (url) => UUID.test(url.pathname) },
  { host: /(^|\.)myworkdayjobs\.com$/i, test: (url) => /\/job\//i.test(url.pathname) },
  { host: /(^|\.)smartrecruiters\.com$/i, test: (url) => /\/[^/]+\/\d{6,}(?:[-/]|$)/.test(url.pathname) },
  { host: /(^|\.)workable\.com$/i, test: (url) => /\/j\/[A-Za-z0-9]+/.test(url.pathname) || /\/view\/[A-Za-z0-9]+/.test(url.pathname) },
  { host: /(^|\.)bamboohr\.com$/i, test: (url) => /\/careers\/\d+/.test(url.pathname) },
  { host: /(^|\.)icims\.com$/i, test: (url) => /\/jobs\/\d+/.test(url.pathname) },
  { host: /(^|\.)jobvite\.com$/i, test: (url) => /\/job\/[^/]+/i.test(url.pathname) },
  { host: /(^|\.)(?:rippling\.com|rippling-ats\.com)$/i, test: (url) => /\/jobs\/[0-9a-f]{8}-[0-9a-f-]{8,}/i.test(url.pathname) || /\/job\/\d+/.test(url.pathname) },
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
  { host: /(^|\.)jobs\.gem\.com$/i, test: (url) => /^\/[^/]+\/[A-Za-z0-9_-]{16,}\/?$/i.test(url.pathname) },
  { host: /(^|\.)dover\.com$/i, test: (url) => UUID.test(url.pathname) },
  { host: /(^|\.)kula\.ai$/i, test: (url) => /\/[^/]+\/\d{3,}-[^/]+/.test(url.pathname) },
  { host: /(^|\.)gusto\.com$/i, test: (url) => /\/postings\/[^/]+/i.test(url.pathname) },
];

const LISTING_WORDS = new Set([
  'search', 'page', 'pages', 'all', 'list', 'index', 'category', 'categories',
  'department', 'departments', 'location', 'locations', 'team', 'teams',
  'openings', 'opening', 'jobs', 'job', 'careers', 'career', 'apply', 'application',
  'students', 'student', 'university', 'universities', 'life', 'culture', 'benefits',
  'perks', 'diversity', 'inclusion', 'faq', 'faqs', 'about', 'blog', 'news', 'privacy',
  'contact', 'login', 'internships', 'early-career', 'how-we-hire', 'our-team',
  'our-teams', 'our-story', 'working-here', 'life-at', 'join', 'join-us', 'work-with-us',
  'current-openings', 'open-positions', 'all-jobs', 'job-openings', 'overview', 'home',
  'apps', 'new', 'info', 'en', 'en-us', 'en-gb',
]);

const ROLE = /(engineer|developer|designer|analyst|scientist|architect|manager|intern|consultant|specialist|recruiter|programmer|devops|researcher|accountant|technician|administrator)/i;

const SHORT_JOB_HOST = /^(grnh\.se|zrec\.ca|dsp\.prng\.co|prng\.co)$/i;

export function hostKey(hostname) {
  return String(hostname || '').toLowerCase().replace(/^www\./, '');
}

export function isAtsHost(hostname) {
  return ATS_HOST.test(hostKey(hostname));
}

function param(url, name) {
  const want = name.toLowerCase();
  for (const [key, value] of url.searchParams) {
    if (key.toLowerCase() === want) return value;
  }
  return '';
}

export function splitUrls(href) {
  const value = String(href || '').trim();
  if (!/^https?:\/\//i.test(value)) return [value];
  const indexes = [];
  for (const match of value.matchAll(/https?:\/\//gi)) indexes.push(match.index);
  if (indexes.length < 2) return [value];
  const cuts = [0];
  for (const index of indexes.slice(1)) {
    const prev = value[index - 1];
    if ('=?&/%"\''.includes(prev)) continue;
    cuts.push(index);
  }
  if (cuts.length === 1) return [value];
  cuts.push(value.length);
  return cuts.slice(0, -1).map((start, index) => value.slice(start, cuts[index + 1]).trim()).filter(Boolean);
}

function segments(pathname) {
  return pathname.split('/').filter(Boolean).map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function isIdSegment(segment) {
  if (isUuid(segment)) return true;
  if (/^\d{5,}$/.test(segment)) return true;
  if (/^[0-9a-f]{16,}$/i.test(segment)) return true;
  if (/^R-?\d{4,}$/i.test(segment)) return true;
  if (/^\d{3,}[-_]/.test(segment)) return true;
  if (/^[A-Za-z0-9]{10,}$/.test(segment) && /\d/.test(segment) && /[A-Za-z]/.test(segment)) return true;
  return false;
}

function isTitleSlug(segment) {
  if (!segment || LISTING_WORDS.has(segment.toLowerCase())) return false;
  if (segment.length < 3) return false;
  return /[-_]/.test(segment) || /\d/.test(segment);
}

function looksLikeRole(segment) {
  if (!segment || LISTING_WORDS.has(segment.toLowerCase())) return false;
  return ROLE.test(segment) && /[-_\d]/.test(segment);
}

function isJobSection(segment) {
  return /^(jobs?|positions?|openings?|vacancies|opportunities|postings|careers?|listings?|job[-_]?details?|job[-_]?detail|job[-_]?application)$/i.test(segment);
}

function isCareerIndex(parts) {
  return parts.some((part) => /^(careers?|jobs?|openings?|positions?|vacancies|opportunities|postings|join-us|work-with-us)$/i.test(part));
}

function queryJob(url) {
  if (/^\d{4,}$/.test(param(url, 'gh_jid') || param(url, 'pid') || param(url, 'ShowJob'))) return true;
  if (isUuid(param(url, 'ashby_jid') || param(url, 'opportunityId'))) return true;
  if (/^\d{3,}$/.test(param(url, 'jobId') || param(url, 'job_id') || param(url, 'jobid'))) return true;
  if (/^job\//i.test(param(url, 'p'))) return true;
  if (param(url, 'gnk').toLowerCase() === 'job' && param(url, 'gni')) return true;
  if (/recruitingbypaycor\.com$/i.test(url.hostname) && param(url, 'id').length >= 8) return true;
  if (/\/view_job$/i.test(url.pathname) && param(url, 'id')) return true;
  return false;
}

function genericJob(url) {
  const parts = segments(url.pathname);
  const applyAt = parts.findIndex((part) => part.toLowerCase() === 'apply');
  if (applyAt >= 0) {
    const token = parts[applyAt + 1] || '';
    if (/^[A-Za-z0-9]{6,}$/.test(token) && parts[applyAt + 2]) return true;
    if (isTitleSlug(token) || looksLikeRole(token)) return true;
  }
  const offerAt = parts.findIndex((part) => part.toLowerCase() === 'o');
  if (offerAt >= 0 && (isTitleSlug(parts[offerAt + 1] || '') || looksLikeRole(parts[offerAt + 1] || ''))) return true;
  const detailsAt = parts.findIndex((part) => /^(details|jobdetails)$/i.test(part));
  if (detailsAt >= 0 && parts.slice(detailsAt + 1).some((part) => /^\d{4,}$/.test(part) || isIdSegment(part) || looksLikeRole(part))) return true;
  if (parts.some((part) => /^apply$/i.test(part)) && parts.some(looksLikeRole)) return true;
  if (parts.length === 1 && looksLikeRole(parts[0])) return true;
  if (parts.length === 2 && looksLikeRole(parts[1]) && /career/i.test(url.hostname)) return true;

  for (let index = 0; index < parts.length; index += 1) {
    if (!isJobSection(parts[index])) continue;
    const rest = parts.slice(index + 1);
    if (rest.some((part) => isIdSegment(part) || isTitleSlug(part) || looksLikeRole(part))) return true;
  }
  return false;
}

function listingPath(url) {
  const path = url.pathname.replace(/\/$/, '') || '/';
  if (/\/(careers?|jobs?|join-us|join|work-with-us|opportunities|openings|positions|vacancies)$/i.test(path)) return true;
  if (/job_board|embed\/job_board/i.test(path)) return true;
  if (/[?&](page|p)=\d+/i.test(url.search) && /job|career|opening|position/i.test(path)) return true;
  return false;
}

function canonicalize(url) {
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1);
  const host = url.hostname;
  if (/(^|\.)greenhouse\.io$/i.test(host) && /\/embed\/job_app$/i.test(url.pathname)) {
    const board = param(url, 'for');
    const token = param(url, 'token');
    if (board && /^\d+$/.test(token)) {
      url.pathname = `/${board}/jobs/${token}`;
      url.search = '';
    }
  }
  if (/(^|\.)ashbyhq\.com$/i.test(host)) url.pathname = url.pathname.replace(/\/application$/i, '');
  if (/(^|\.)gusto\.com$/i.test(host)) url.pathname = url.pathname.replace(/\/applicants$/i, '');
  if (/(^|\.)lever\.co$/i.test(host)) url.pathname = url.pathname.replace(/\/apply$/i, '');
  if (/(^|\.)rippling\.com$/i.test(host)) url.pathname = url.pathname.replace(/\/apply$/i, '');
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1);
}

export function normalizeUrl(href, base) {
  let url;
  try {
    url = new URL(href, base);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const hashJob = url.hash.match(/^#\/jobs?\/(\d+)/i);
  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  canonicalize(url);
  for (const key of [...url.searchParams.keys()]) {
    const lower = key.toLowerCase();
    if (lower.startsWith('utm_') || TRACKING_PARAMS.has(lower)) url.searchParams.delete(key);
  }
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1);
  if (hashJob) url.hash = `#/jobs/${hashJob[1]}`;
  return url.toString();
}

export function cleanTitle(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

export function titleFromUrl(url) {
  try {
    const last = new URL(url).pathname.split('/').filter(Boolean).pop() || '';
    return cleanTitle(last.replace(/[-_]+/g, ' ').replace(/\.[a-z0-9]+$/i, ''));
  } catch {
    return '';
  }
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
  if (/(^|\.)(boards-api\.greenhouse\.io|api\.lever\.co|api\.ashbyhq\.com|api\.smartrecruiters\.com)$/i.test(host)) return 'skip';
  if (isAtsHost(host) && /\/api\//i.test(path)) return 'skip';
  if (/myworkdayjobs\.com$/i.test(host) && /\/wday\//i.test(path)) return 'skip';
  if (/(^|\.)ziprecruiter\.com$/i.test(host) && /\/jobs-search(?:\/|$)/i.test(path)) return 'listing';

  const includes = options.jobUrlIncludes || [];
  if (includes.some((snippet) => snippet && urlString.toLowerCase().includes(String(snippet).toLowerCase()))) return 'job';
  if (/^#\/jobs?\/\d+/i.test(url.hash)) return 'job';
  if (queryJob(url)) return 'job';
  for (const rule of JOB_RULES) {
    if (rule.host.test(host) && rule.test(url)) return 'job';
  }
  if (SHORT_JOB_HOST.test(hostKey(host)) && segments(path).length >= 1) return 'job';
  if (genericJob(url)) return 'job';
  if (isAtsHost(host) || listingPath(url) || isCareerIndex(segments(path))) return 'listing';
  return 'skip';
}

export function normalizeStartUrls(value) {
  const list = Array.isArray(value) ? value : [];
  const urls = [];
  for (const item of list) {
    const raw = typeof item === 'string' ? item : item?.url;
    if (!raw) continue;
    for (const part of splitUrls(raw)) {
      const url = normalizeUrl(part, part);
      if (url) urls.push(url);
    }
  }
  return [...new Set(urls)];
}

export function rememberJob(map, href, base, title, options) {
  for (const part of splitUrls(href)) {
    const url = normalizeUrl(part, base || part);
    if (!url || classifyUrl(url, options) !== 'job') continue;
    const cleaned = cleanTitle(title);
    const fallback = titleFromUrl(url);
    const current = map.get(url);
    if (!current) map.set(url, cleaned || fallback);
    else if (cleaned && (current === fallback || cleaned.length > current.length)) map.set(url, cleaned);
  }
}

function addLink(jobs, listings, href, base, title, options) {
  for (const part of splitUrls(href)) {
    const url = normalizeUrl(part, base);
    if (!url) continue;
    const kind = classifyUrl(url, options);
    if (kind === 'job') rememberJob(jobs, url, url, title, options);
    else if (kind === 'listing') listings.add(url);
  }
}

function readJobPostings(value, jobs, listings, base, options) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) readJobPostings(item, jobs, listings, base, options);
    return;
  }
  const type = value['@type'];
  const types = (Array.isArray(type) ? type : [type]).map((item) => String(item || '').toLowerCase());
  if (types.includes('jobposting')) {
    const link = typeof value.url === 'string' ? value.url : value.sameAs;
    if (typeof link === 'string') addLink(jobs, listings, link, base, value.title, options);
  }
  if (value['@graph']) readJobPostings(value['@graph'], jobs, listings, base, options);
}

function collectTextUrls(text, jobs, listings, base, options) {
  const source = String(text || '').replace(/\\\//g, '/').replace(/\\u002f/gi, '/');
  for (const match of source.matchAll(/https?:\/\/[^\s"'<>]+/g)) {
    const href = match[0].replace(/&amp;/gi, '&').replace(/[),.;'"]+$/g, '');
    addLink(jobs, listings, href, base, '', options);
  }
}

export function extractFromPage($, pageUrl, options = {}) {
  const jobs = new Map();
  const listings = new Set();

  $('a[href], area[href], iframe[src], link[href]').each((_, el) => {
    addLink(jobs, listings, $(el).attr('href') || $(el).attr('src'), pageUrl, $(el).text(), options);
  });
  $('[data-href], [data-url], [data-job-url]').each((_, el) => {
    const href = $(el).attr('data-href') || $(el).attr('data-url') || $(el).attr('data-job-url');
    addLink(jobs, listings, href, pageUrl, $(el).text(), options);
  });
  $('script').each((_, el) => {
    collectTextUrls($(el).text() || $(el).attr('src'), jobs, listings, pageUrl, options);
  });
  collectTextUrls($.root().html(), jobs, listings, pageUrl, options);
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      readJobPostings(JSON.parse($(el).text()), jobs, listings, pageUrl, options);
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
