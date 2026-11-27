import { cleanTitle, normalizeUrl } from './extract.js';

const LOCALE = /^[a-z]{2}-[a-z]{2}$/i;
const PAGE_CAP = 400;
const JOB_CAP = 20000;

function segments(pathname) {
  return pathname.split('/').filter(Boolean).map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });
}

function decodeXml(value) {
  return String(value || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function job(href, title, base) {
  const url = normalizeUrl(href, base || href);
  if (!url) return null;
  return { url, title: cleanTitle(decodeXml(title)) };
}

function jobsFrom(pairs, base) {
  return pairs.map(([href, title]) => job(href, title, base)).filter(Boolean);
}

function greenhousePlan(token) {
  const id = `greenhouse:${token.toLowerCase()}`;
  return {
    id,
    url: `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const jobs = jobsFrom((data.jobs || []).map((item) => [item.absolute_url, item.title]));
      return { jobs, next: null };
    },
  };
}

function leverPlan(company) {
  return {
    id: `lever:${company.toLowerCase()}`,
    url: `https://api.lever.co/v0/postings/${encodeURIComponent(company)}?mode=json`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const rows = Array.isArray(data) ? data : [];
      const jobs = jobsFrom(rows.map((item) => [
        item.hostedUrl || `https://jobs.lever.co/${company}/${item.id}`,
        item.text,
      ]));
      return { jobs, next: null };
    },
  };
}

function ashbyPlan(board) {
  return {
    id: `ashby:${board.toLowerCase()}`,
    url: `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const jobs = jobsFrom((data.jobs || [])
        .filter((item) => item && item.isListed !== false && item.jobUrl)
        .map((item) => [item.jobUrl, item.title]));
      return { jobs, next: null };
    },
  };
}

function smartRecruitersPlan(company, offset = 0) {
  const plan = {
    id: `smartrecruiters:${company.toLowerCase()}`,
    url: `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(company)}/postings?limit=100&offset=${offset}`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const content = Array.isArray(data.content) ? data.content : [];
      const jobs = jobsFrom(content.map((item) => [
        `https://jobs.smartrecruiters.com/${company}/${item.id}`,
        item.name,
      ]));
      const total = Number(data.totalFound ?? 0);
      const nextOffset = offset + content.length;
      const next = content.length && nextOffset < total
        ? smartRecruitersPlan(company, nextOffset)
        : null;
      return { jobs, next };
    },
  };
  return plan;
}

function workablePlan(account, token = '') {
  const body = {
    query: '',
    department: [],
    location: [],
    workplace: [],
    worktype: [],
  };
  if (token) body.token = token;
  return {
    id: `workable:${account.toLowerCase()}`,
    url: `https://apply.workable.com/api/v3/accounts/${encodeURIComponent(account)}/jobs`,
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(body),
    parse(text) {
      const data = JSON.parse(text);
      const results = Array.isArray(data.results) ? data.results : [];
      const jobs = jobsFrom(results
        .filter((item) => item.shortcode)
        .map((item) => [`https://apply.workable.com/${account}/j/${item.shortcode}`, item.title]));
      const next = data.nextPage && data.nextPage !== token ? workablePlan(account, data.nextPage) : null;
      return { jobs, next };
    },
  };
}

function breezyPlan(host) {
  return {
    id: `breezy:${host.toLowerCase()}`,
    url: `https://${host}/json`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const rows = Array.isArray(data) ? data : [];
      const jobs = jobsFrom(rows.map((item) => [item.url, item.name]), `https://${host}/`);
      return { jobs, next: null };
    },
  };
}

function recruiteePlan(host) {
  const origin = `https://${host}`;
  return {
    id: `recruitee:${host.toLowerCase()}`,
    url: `${origin}/api/offers/`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const jobs = jobsFrom((data.offers || []).map((item) => [
        item.careers_url || item.url || (item.slug ? `${origin}/o/${item.slug}` : ''),
        item.title,
      ]), origin);
      return { jobs, next: null };
    },
  };
}

function personioPlan(host) {
  const origin = `https://${host}`;
  return {
    id: `personio:${host.toLowerCase()}`,
    url: `${origin}/xml`,
    method: 'GET',
    headers: { accept: 'application/xml, text/xml' },
    parse(text) {
      const jobs = [];
      for (const block of String(text).split(/<position\b/i).slice(1)) {
        const id = decodeXml((block.match(/<id[^>]*>([\s\S]*?)<\/id>/i) || [])[1] || '');
        const name = decodeXml((block.match(/<name[^>]*>([\s\S]*?)<\/name>/i) || [])[1] || '');
        const row = job(`${origin}/job/${id.trim()}`, name, origin);
        if (id.trim() && row) jobs.push(row);
      }
      return { jobs, next: null };
    },
  };
}

function bambooPlan(host) {
  const origin = `https://${host}`;
  return {
    id: `bamboohr:${host.toLowerCase()}`,
    url: `${origin}/careers/list`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const jobs = jobsFrom((data.result || []).map((item) => [
        `${origin}/careers/${item.id}`,
        item.jobOpeningName,
      ]), origin);
      return { jobs, next: null };
    },
  };
}

function ripplingPlan(board, page = 0) {
  return {
    id: `rippling:${board.toLowerCase()}`,
    url: `https://ats.rippling.com/api/v2/board/${encodeURIComponent(board)}/jobs?page=${page}`,
    method: 'GET',
    headers: { accept: 'application/json' },
    parse(text) {
      const data = JSON.parse(text);
      const items = Array.isArray(data.items) ? data.items : [];
      const jobs = jobsFrom(items.map((item) => [item.url, item.name]));
      const totalPages = Number(data.totalPages ?? 1);
      const current = Number(data.page ?? page);
      const next = current + 1 < totalPages ? ripplingPlan(board, current + 1) : null;
      return { jobs, next };
    },
  };
}

function workdayUrl(origin, site, externalPath) {
  const path = externalPath.startsWith('/') ? externalPath : `/${externalPath}`;
  const prefix = `/${site}`.toLowerCase();
  if (path.toLowerCase() === prefix || path.toLowerCase().startsWith(`${prefix}/`)) return `${origin}${path}`;
  return `${origin}/${site}${path}`;
}

function workdayPlan(host, tenant, site, offset = 0) {
  return {
    id: `workday:${host.toLowerCase()}/${site.toLowerCase()}`,
    url: `https://${host}/wday/cxs/${encodeURIComponent(tenant)}/${encodeURIComponent(site)}/jobs`,
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ appliedFacets: {}, limit: 20, offset, searchText: '' }),
    parse(text) {
      const data = JSON.parse(text);
      const postings = Array.isArray(data.jobPostings) ? data.jobPostings : [];
      const origin = `https://${host}`;
      const jobs = jobsFrom(postings
        .filter((item) => item.externalPath)
        .map((item) => [workdayUrl(origin, site, item.externalPath), item.title]));
      const total = Number(data.total ?? 0);
      const nextOffset = offset + postings.length;
      const next = postings.length && nextOffset < total ? workdayPlan(host, tenant, site, nextOffset) : null;
      return { jobs, next };
    },
  };
}

function greenhouseToken(url) {
  if (!/(^|\.)greenhouse\.io$/i.test(url.hostname) || /^boards-api\./i.test(url.hostname)) return '';
  const parts = segments(url.pathname);
  if (parts[0]?.toLowerCase() === 'embed') return url.searchParams.get('for') || '';
  return parts[0] && parts[0].toLowerCase() !== 'embed' ? parts[0] : '';
}

export function boardFetchPlan(urlString) {
  let url;
  try {
    url = new URL(urlString);
  } catch {
    return null;
  }
  const host = url.hostname;
  const parts = segments(url.pathname).filter((part) => !LOCALE.test(part));

  const greenhouse = greenhouseToken(url);
  if (greenhouse) return greenhousePlan(greenhouse);

  if (host === 'jobs.lever.co' && parts[0]) return leverPlan(parts[0]);
  if (host === 'jobs.ashbyhq.com' && parts[0]) return ashbyPlan(parts[0]);
  if (host === 'jobs.smartrecruiters.com' && parts[0]) return smartRecruitersPlan(parts[0]);

  if (host === 'apply.workable.com' && parts[0] && !/^api$/i.test(parts[0])) return workablePlan(parts[0]);

  if (host.endsWith('.breezy.hr')) {
    const company = host.slice(0, -'.breezy.hr'.length);
    if (company && !company.includes('.') && company !== 'www') return breezyPlan(host);
  }
  if (host.endsWith('.recruitee.com')) {
    const company = host.slice(0, -'.recruitee.com'.length);
    if (company && company !== 'www') return recruiteePlan(host);
  }
  if (/\.jobs\.personio\.(com|de)$/i.test(host)) return personioPlan(host);
  if (host.endsWith('.bamboohr.com')) {
    const company = host.slice(0, -'.bamboohr.com'.length);
    if (company && !company.includes('.') && company !== 'www') return bambooPlan(host);
  }
  if (host === 'ats.rippling.com' && parts[0] && !/^api$/i.test(parts[0])) return ripplingPlan(parts[0]);

  const workday = host.match(/^([^.]+)\.wd\d+\.myworkdayjobs\.com$/i);
  if (workday && parts[0] && !/^wday$/i.test(parts[0]) && !/^job$/i.test(parts[0]) && !/\/wday\//i.test(url.pathname)) {
    return workdayPlan(host, workday[1], parts[0]);
  }
  return null;
}

function responseText(body) {
  if (typeof body === 'string') return body;
  if (body == null) return '';
  return Buffer.isBuffer(body) ? body.toString('utf8') : String(body);
}

export async function collectBoardJobs(sendRequest, pageUrl, limit = JOB_CAP) {
  let request = boardFetchPlan(pageUrl);
  if (!request) return null;
  const id = request.id;
  const jobs = [];
  let pages = 0;
  let truncated = false;
  while (request && pages < PAGE_CAP && jobs.length < limit) {
    pages += 1;
    let response = null;
    let status = 0;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        response = await sendRequest({
          url: request.url,
          method: request.method || 'GET',
          headers: request.headers,
          body: request.body,
          responseType: 'text',
          throwHttpErrors: false,
        });
        status = response.statusCode ?? response.status ?? 0;
      } catch {
        response = null;
        status = 0;
      }
      if (status >= 200 && status < 300) break;
      const retry = !status || status === 429 || status === 503;
      if (!retry || attempt === 3) break;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
    if (!response || status < 200 || status >= 300) {
      return pages === 1 ? { id, jobs: null, truncated: false } : { id, jobs, truncated: true };
    }
    let parsed;
    try {
      parsed = request.parse(responseText(response.body));
    } catch {
      parsed = null;
    }
    if (!parsed) return pages === 1 ? { id, jobs: null, truncated: false } : { id, jobs, truncated: true };
    jobs.push(...parsed.jobs);
    request = parsed.next;
  }
  if (request) truncated = true;
  return { id, jobs, truncated };
}
