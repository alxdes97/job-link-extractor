import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from 'cheerio';

import { boardFetchPlan, collectBoardJobs } from '../src/boards.js';
import { classifyUrl, extractFromPage, normalizeUrl, splitUrls } from '../src/extract.js';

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

const JOB_URLS = [
  'https://jobs.ashbyhq.com/bayesianhealth/4c32de3a-78fd-4046-a70b-c2fa8b0417a7/',
  'https://jobs.ashbyhq.com/concentrate%20ai/c603e7c5-3e26-4dce-97a5-c445685e388c/',
  'https://jobs.ashbyhq.com/P-1%20AI/d34e1c45-e51d-47bf-a0ee-064e6ca3467b',
  'https://jobs.ashbyhq.com/ChartHop/bd27addb-5e0f-48a5-b93e-d903b4a8e76c/application?src=LinkedIn+Paid',
  'https://www.lumos.com/careers?ashby_jid=52e98603-8302-4bf1-9bdb-6ab829c8e701',
  'https://gardens.dev/careers?ashby_jid=bb6bdd98-ca95-4966-9f08-feb8cfa81b49',
  'https://job-boards.greenhouse.io/unframe/jobs/5010248101',
  'https://job-boards.eu.greenhouse.io/tensorops/jobs/5019275101',
  'https://job-boards.greenhouse.io/embed/job_app?for=thesiscareers&token=5281189007',
  'https://owllabs.com/careers?gh_jid=6238451004',
  'https://grnh.se/0d011oc48us',
  'https://www.bill.com/job?6202740004&gh_jid=6202740004',
  'https://jobs.lever.co/Flex/94e2c098-99e8-4737-97a0-e4a5cafd749b',
  'https://michaelsenergy.bamboohr.com/careers/207',
  'https://caci.wd1.myworkdayjobs.com/External/job/Remote-Any-State/SME-Software-Developer---REMOTE_334096',
  'https://medimpact.wd5.myworkdayjobs.com/MedImpact/job/San-Diego-CA/Software-Engineer-III_JR102991',
  'https://builtin.com/job/senior-software-engineer-devops/11875445',
  'https://builtin.com/job/founding-security-engineer/11892373',
  'https://apply.workable.com/anza-xyz/j/D7974B0A15/',
  'https://jobs.workable.com/view/oahNmg3CaKVm3LsNX9Fmgw/remote-senior-staff-software-engineer',
  'https://app.dover.com/apply/QFlow.ai/d8867b95-93be-4a41-b708-bf8f862e754d',
  'https://jobs.dover.com/bond-studio/59a07a33-a8e1-4f99-8b4d-d2fdda81b67e',
  'https://jobs.dover.com/aecbf436-adb4-4ff0-92fb-ff8313ce7c45/9f38e5d5-c284-401d-957a-4b1d97a06b50',
  'https://app.dover.com/apply/Connections%20Outsourcing/a55327ec-5e55-46c6-bcff-1332614fa056',
  'https://strive.breezy.hr/p/f879f717b552-software-engineer-laravel',
  'https://jobs.gem.com/tsuga/am9icG9zdDrvfOC-D9wbFmAcT4qAGViK',
  'https://jobs.gem.com/ocient-inc-/am9icG9zdDpCyK1l7ZPiGpgGYcGcXV41',
  'https://jobs.gusto.com/postings/daero-software-engineer-full-stack-7ac04a76-f92e-40bf-8014-e206728a0b00',
  'https://ats.rippling.com/limble-solutions/jobs/8a6aad1f-8d15-4581-8694-3fe7502d58fe',
  'https://archesys.rippling-ats.com/job/867036/ruby-on-rails-full-stack-engineer',
  'https://xnurta.rippling-ats.com/job/1078831/senior-ai-engineer-senior-algorithm-engineer',
  'https://callieregroup.zohorecruit.com/jobs/careers/531753000016529052/Senior-AI-Engineer',
  'https://moring.zohorecruit.in/jobs/Careers/234399000001023066/Senior-AI-Platform-Engineer-Tech-Lead',
  'https://highroller-careers.com/o/senior-software-engineer',
  'https://jobs.emergentsoftware.net/o/senior-software-engineer-3',
  'https://matcha.fm/apply/product-engineer',
  'https://kipu-quantum.jobs.personio.com/job/2879536',
  'https://recruiting2.ultipro.com/MUN1001MCHK/JobBoard/acccd54e-ac6e-44a1-a6d4-8a1f25cceea3/OpportunityDetail?opportunityId=3d61c500-8408-4afb-a5aa-9776b167f1ad',
  'https://jobs.smartrecruiters.com/NBCUniversal3/744000158379625-network-engineer',
  'https://jobs.smartrecruiters.com/CapTechConsulting/744000115233343-machine-learning-data-science-engineer-',
  'https://hdjm.fa.ca2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_5/job/2263',
  'https://jpmc.fa.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/210807025',
  'https://recruiting.paylocity.com/Recruiting/Jobs/Details/4626899',
  'https://recruiting.paylocity.com/recruiting/jobs/Details/4528356/Docupace-Technologies/Senior-Full-Stack-Software-Developer',
  'https://www.paycomonline.net/v4/ats/web.php/portal/01E3817CC44C51365B67FADFEF148A24/jobs/250912',
  'https://workforcenow.adp.com/mascsr/default/mdf/recruitment/recruitment.html?cid=02042b6e-73c8-47ff-ad23-1b112ded7538&jobId=521606',
  'https://workforcenow.cloud.adp.com/mascsr/default/mdf/recruitment/recruitment.html?cid=0ab83711&jobId=96166',
  'https://empower.na.teamtailor.com/jobs/685479-software-engineer-iii',
  'https://emtakllc.catsone.com/careers/83240/jobs/16869770-Sr-Software-Engineer-L3',
  'https://app.trinethire.com/companies/657292-clarvos-llc/jobs/123330-sr-devops-engineer',
  'https://www1.jobdiva.com/portal/?a=TOKEN#/jobs/33314635',
  'https://recruiterflow.com/recruitingfromscratch/jobs/5236',
  'https://recruiterflow.com/HR/jobs/547',
  'https://receptive.pinpointhq.com/en/postings/ffa7e28f-e861-4cf0-8bbd-153fc1f6e499',
  'https://astrolab.pinpointhq.com/postings/abbcb25b-97b0-4676-8925-55a4e15cb18a/applications/new',
  'https://causalens.recruitee.com/o/lead-forward-deployed-ai-engineer',
  'https://www.ycombinator.com/companies/omnistrate/jobs/L0WAiFF-senior-platform-engineer-us',
  'https://himalayas.app/companies/veeva-systems/jobs/senior-software-engineer-python',
  'https://jobright.ai/jobs/info/6ad13831256e49282e65389c',
  'https://careers-amivero.icims.com/jobs/2312/senior-data-engineer/job',
  'https://filigran.io/careers/8eda9fa6-004d-4a30-a217-78da865380dd',
  'https://omega-solutions-inc.careerplug.com/jobs/3687274/apps/new',
  'https://sygnasolutions.betterteam.com/lead-ai-ml-engineer-enterprise-finance',
  'https://4mindsai.hiringthing.com/job/982051/forward-deployed-engineer',
  'https://aretecinc.isolvedhire.com/jobs/1906147',
  'https://recruitingbypaycor.com/career/JobIntroduction.action?clientId=abc&id=8a7885aca18473fa01a1ac4d0b6f0f7d',
  'https://careers.sphereco.com/apply/X108Psc9Ko/Senior-PlatformImplementation-Engineer',
  'https://ettex.cloud/company/careers/senior-frontend-engineer',
  'https://prysm.health/careers/frontend-engineer/',
  'https://paramark.com/careers/software-engineer-l4-remote',
  'https://careers.pipercompanies.com/details/3782/full_stack_engineer',
  'https://careers.rocket.com/us/en/job/RCARCAUSR083895EXTERNALENUS/Software-Engineer-I',
  'https://careers.daerogroup.com/listing/backend-platform-engineer-l2',
  'https://careers.kula.ai/invoca/69413-software-engineer-ii-conversation-intelligence',
  'https://housing.cloud/careers/senior-platform-engineer',
  'https://deffai.com/careers/founding-engineer/',
  'https://www.rhinogram.com/senior-software-engineer-1',
  'https://transparerx.com/javascript-developer-1',
  'https://www.insking.us/artificial-intelligence-researcher',
  'https://altinity.com/job/clickhouse-support-engineer/',
  'https://www.twobarrels.com/jobs/software/software-engineer/',
  'https://dashdevs.com/careers/senior-nodejs-nestjs-engineer/',
  'https://www.navabenefits.com/jobs/ai-engineer',
  'https://www.careers-page.com/productgenius/job/L46WR3XV',
  'https://zovu.careers-page.com/jobs/64423a26-7bb7-43da-8b19-76608bc7e03f',
  'https://careerpage.co/gururo-private-limited/software-developer-gu276',
  'https://www.adzuna.com/details/5939784198',
  'https://apply.appone.com/job/6af289f34c271104dec8c558',
  'https://jobs.vaco.com/job/235/senior_ai_developer_palantir_ai_platform/en',
  'https://www.ilikedesi.com/careers?gnk=job&gni=8a7887aca18473d901a1b26588ff1ab2',
  'https://www.metacareers.com/profile/job_details/2486789151677735/',
  'https://careers.mantech.com/en_US/careers/JobDetail/Senior-AI-Developer/67191',
  'https://www.rgarecareers.com/us/en/job/J29537/Lead-AI-Engineer',
  'https://careers.abbvie.com/en/job/agentic-ai-security-engineer-in-north-chicago-il-jid-36131',
  'https://internaljobs.centurylink.com/job/Remote-Principal-Software-Development-Engineer/1452830600/',
  'https://careers.scopely.com/us/en/job/5372408008/Senior-Software-Engineer-Backend-WWE-Champions',
  'https://careers.firstam.com/job/R058813/Full-Stack-Senior-Software-Engineer-Remote',
  'https://jobs.fearless.com/us/en/job/FMDFABUSP100116ENUS/Artificial-Intelligence-Machine-Learning-Engineer-Senior-Consultant',
  'https://jobs.gainwelltechnologies.com/job/Any-city-AI-Software-Engineer-NY-99999/1443540300/',
  'https://careers.l3harris.com/en/job/-/-/4832/100486595392',
  'https://careers-inc.nttdata.com/job/Nashville-Sr_-DevOps-Cloud-Engineer-TN-37201/1449085600/',
  'https://symetra.eightfold.ai/careers/job/446720354520',
  'https://dsp.prng.co/DMHS2cb',
  'https://zrec.ca/Aytct',
  'https://peraton.jibeapply.com/jobs/173329',
  'https://jobs.jobvite.com/metaphaseconsulting/job/o1W9Bfwr',
  'https://www.synergybis.com/careers/?p=job/oJN2AfwS',
  'https://onecall.avature.net/careers/JobDetail/Sr-AI-Engineer/6134',
  'https://thermofisher.phenompro.com/global/en/job/R-01373887/Sr-Engineer-AI',
  'https://secure7.saashr.com/ta/6218528.careers?ShowJob=654784970',
  'https://jobs.techtree.dev/job/9031845c-9a27-4d5c-b050-287bc462b60c/apply',
  'https://machinele.com/view_job?mode=apply&id=39865',
  'https://missionstaff.com/jobsportal/#/jobs/11817',
  'https://www.comeet.com/jobs/exodigo/89.005/forward-deployed-engineer/38.579-EC.403',
  'https://winonait.careers.hibob.com/jobs/ef0ca0ff-db34-4c88-9216-24383a85a56c',
  'https://app.loxo.co/job/Mjg0NzAtbWFkZjE0eWJ3bDh4Zm1sZw==',
  'https://elogic.discovered.ai/job-details/77015',
  'https://myintro.ai/full-stack-ai-engineer/apply',
  'https://wiserbrand.com/positions/senior-software-engineer-node-js-typescript-aws/',
  'https://www.flexzo.ai/us/jobs/remote-machine-learning-engineer-us-based-dallas-a27ba5a2/',
  'https://superworq.com/jobs/USA3-3215624264',
  'https://mailermen.com/jobs/full-stack-software-engineer-clearance-required-remote-usa-670',
  'https://jobs.ajg.com/ajg-global/jobs/62031',
  'https://careers.roblox.com/jobs/8037101',
  'https://jobs.autodesk.com/careers/job/1443153902328',
  'https://abnormal.ai/careers/jobs/8197230003',
  'https://bitmovin.com/careers/8653416002?gh_jid=8653416002',
  'https://www.moduscreate.com/careers/8210838003',
  'https://zoo.dev/jobs/4690541005',
  'https://www.hubspot.com/careers/jobs/8208410',
  'https://seatgeek.com/jobs/7909225',
  'https://ionq.com/job?gh_jid=6223708004',
  'https://www.samsara.com/company/careers/roles/8186910?gh_jid=8186910',
  'https://getbrick.com/pages/careers-at-brick?gh_jid=4522768009',
  'https://www.signifytechnology.com/jobs/Product-Lead-Engineer-21923/',
  'https://belaytechnologies.applytojob.com/apply/NwCKNMYnE1/Senior-Software-Engineer',
  'https://crowdstrike.wd5.myworkdayjobs.com/crowdstrikecareers/job/USA---Redmond-WA/Sr-Engineer---Dev-Experience-Sensor_R30754',
  'https://www.comeet.com/jobs/qodo/B8.00B/senior-devops-engineer/DB.271',
  'https://intermedia.pinpointhq.com/en/postings/43d51429-a8e8-4bb9-b228-ba8957da882e',
];

test('recognizes the job-link shapes returned by career sites', () => {
  const missed = JOB_URLS.filter((url) => classifyUrl(url) !== 'job');
  assert.deepEqual(missed, []);
});

test('does not treat a job-search page as a posting', () => {
  assert.notEqual(classifyUrl('https://www.ziprecruiter.com/jobs-search?search=Engineer&location=USA'), 'job');
  assert.notEqual(classifyUrl('https://www.ziprecruiter.com/jobs-search/2?search=software+engineer'), 'job');
});

test('follows a department page and keeps a titled career path as a job', () => {
  assert.equal(classifyUrl('https://example.com/careers/engineering'), 'listing');
  assert.equal(classifyUrl('https://example.com/careers/frontend-engineer'), 'job');
  assert.equal(classifyUrl('https://example.com/careers/our-team'), 'listing');
});

test('canonicalizes board links that point at the same posting', () => {
  assert.equal(
    normalizeUrl('https://job-boards.greenhouse.io/embed/job_app?for=thesiscareers&token=5281189007&gh_src=abc', 'https://example.com'),
    'https://job-boards.greenhouse.io/thesiscareers/jobs/5281189007',
  );
  assert.equal(
    normalizeUrl('https://jobs.ashbyhq.com/wealthbox/5bcced88-d658-427d-9434-4d0313fbc17e/application/?utm_source=x', 'https://example.com'),
    'https://jobs.ashbyhq.com/wealthbox/5bcced88-d658-427d-9434-4d0313fbc17e',
  );
  assert.equal(
    normalizeUrl('https://www1.jobdiva.com/portal/?a=TOKEN&jr_id=abc#/jobs/33314635?compid=0', 'https://example.com'),
    'https://www1.jobdiva.com/portal?a=TOKEN#/jobs/33314635',
  );
  const glued = 'https://jobs.gusto.com/postings/clearvector-inc-principal-software-engineer-b337ba76-26e1-41b9-9385-d0bc6402578chttps://jobs.gusto.com/postings/clearvector-inc-principal-software-engineer-b337ba76-26e1-41b9-9385-d0bc6402578c/applicants';
  const parts = splitUrls(glued).map((part) => normalizeUrl(part, part));
  assert.deepEqual(parts, [
    'https://jobs.gusto.com/postings/clearvector-inc-principal-software-engineer-b337ba76-26e1-41b9-9385-d0bc6402578c',
    'https://jobs.gusto.com/postings/clearvector-inc-principal-software-engineer-b337ba76-26e1-41b9-9385-d0bc6402578c',
  ]);
});

test('reads an applicant-tracking link embedded in a script', () => {
  const $ = load(`
    <script>window.jobs = {"url":"https:\\/\\/jobs.ashbyhq.com\\/acme\\/123e4567-e89b-12d3-a456-426614174000"};</script>
  `);
  const { jobs } = extractFromPage($, 'https://example.com/careers');
  assert.ok(jobs.some((job) => job.url === 'https://jobs.ashbyhq.com/acme/123e4567-e89b-12d3-a456-426614174000'));
});

test('plans a full Greenhouse board from an embed link', () => {
  const plan = boardFetchPlan('https://job-boards.eu.greenhouse.io/embed/job_app?for=tensorops&token=5019275101');
  assert.equal(plan.id, 'greenhouse:tensorops');
  assert.equal(plan.url, 'https://boards-api.greenhouse.io/v1/boards/tensorops/jobs');
  const parsed = plan.parse(JSON.stringify({
    jobs: [{ absolute_url: 'https://job-boards.eu.greenhouse.io/tensorops/jobs/5019275101?utm_source=x', title: 'Engineer' }],
  }));
  assert.equal(parsed.jobs[0].url, 'https://job-boards.eu.greenhouse.io/tensorops/jobs/5019275101');
  assert.equal(parsed.jobs[0].title, 'Engineer');
});

test('pages through Workable, Workday, Rippling, and SmartRecruiters', () => {
  const workable = boardFetchPlan('https://apply.workable.com/crewai/j/AAA/');
  const workablePage = workable.parse(JSON.stringify({
    total: 2,
    nextPage: 'NEXT',
    results: [{ shortcode: 'AAA', title: 'One' }],
  }));
  assert.equal(workablePage.jobs[0].url, 'https://apply.workable.com/crewai/j/AAA');
  assert.match(workablePage.next.body, /NEXT/);

  const workday = boardFetchPlan('https://caci.wd1.myworkdayjobs.com/en-US/External');
  assert.equal(workday.id, 'workday:caci.wd1.myworkdayjobs.com/external');
  const workdayPage = workday.parse(JSON.stringify({
    total: 25,
    jobPostings: [{ title: 'Engineer', externalPath: '/job/Remote/Engineer_1' }],
  }));
  assert.equal(workdayPage.jobs[0].url, 'https://caci.wd1.myworkdayjobs.com/External/job/Remote/Engineer_1');
  assert.match(workdayPage.next.body, /"offset":1/);

  const rippling = boardFetchPlan('https://ats.rippling.com/de-DE/limble-solutions/jobs/5d0641b0-5d36-4f3c-b34d-466bf2f935b4');
  assert.equal(rippling.id, 'rippling:limble-solutions');
  const ripplingPage = rippling.parse(JSON.stringify({
    page: 0,
    totalPages: 2,
    items: [{ url: 'https://ats.rippling.com/limble-solutions/jobs/5d0641b0-5d36-4f3c-b34d-466bf2f935b4', name: 'Engineer' }],
  }));
  assert.equal(ripplingPage.next.url, 'https://ats.rippling.com/api/v2/board/limble-solutions/jobs?page=1');

  const smart = boardFetchPlan('https://jobs.smartrecruiters.com/Veilant/744000162810199-software-engineer-front-end');
  const smartPage = smart.parse(JSON.stringify({
    totalFound: 2,
    content: [{ id: '744000162810199', name: 'Software Engineer, Front End' }],
  }));
  assert.equal(smartPage.jobs[0].url, 'https://jobs.smartrecruiters.com/Veilant/744000162810199');
  assert.match(smartPage.next.url, /offset=1/);
});

test('reads Lever, Ashby, BambooHR, Breezy, Recruitee, and Personio payloads', () => {
  const lever = boardFetchPlan('https://jobs.lever.co/Flex/94e2c098-99e8-4737-97a0-e4a5cafd749b').parse(JSON.stringify([
    { hostedUrl: 'https://jobs.lever.co/Flex/94e2c098-99e8-4737-97a0-e4a5cafd749b', text: 'Engineer' },
  ]));
  assert.equal(lever.jobs[0].title, 'Engineer');

  const ashby = boardFetchPlan('https://jobs.ashbyhq.com/concentrate%20ai/c603e7c5-3e26-4dce-97a5-c445685e388c').parse(JSON.stringify({
    jobs: [{ jobUrl: 'https://jobs.ashbyhq.com/concentrate%20ai/c603e7c5-3e26-4dce-97a5-c445685e388c', title: 'Engineer', isListed: true }],
  }));
  assert.equal(ashby.jobs[0].url, 'https://jobs.ashbyhq.com/concentrate%20ai/c603e7c5-3e26-4dce-97a5-c445685e388c');

  const bamboo = boardFetchPlan('https://michaelsenergy.bamboohr.com/careers/207').parse(JSON.stringify({
    result: [{ id: '207', jobOpeningName: 'Energy Engineer' }],
  }));
  assert.equal(bamboo.jobs[0].url, 'https://michaelsenergy.bamboohr.com/careers/207');

  const breezy = boardFetchPlan('https://strive.breezy.hr/p/f879f717b552-software-engineer-laravel').parse(JSON.stringify([
    { url: 'https://strive.breezy.hr/p/f879f717b552-software-engineer-laravel', name: 'Software Engineer - Laravel' },
  ]));
  assert.equal(breezy.jobs[0].title, 'Software Engineer - Laravel');

  const recruitee = boardFetchPlan('https://causalens.recruitee.com/o/lead-forward-deployed-ai-engineer').parse(JSON.stringify({
    offers: [{ careers_url: 'https://causalens.recruitee.com/o/lead-forward-deployed-ai-engineer', title: 'Lead Forward-Deployed AI Engineer' }],
  }));
  assert.equal(recruitee.jobs.length, 1);

  const personio = boardFetchPlan('https://kipu-quantum.jobs.personio.com/job/2879536').parse(`
    <position><id>2879536</id><name>Senior Engineer</name></position>
  `);
  assert.equal(personio.jobs[0].url, 'https://kipu-quantum.jobs.personio.com/job/2879536');
  assert.equal(personio.jobs[0].title, 'Senior Engineer');
});

test('collects board jobs and reports a failed board', async () => {
  const ok = await collectBoardJobs(async (options) => {
    assert.match(options.url, /boards-api\.greenhouse\.io\/v1\/boards\/unframe\/jobs/);
    return {
      statusCode: 200,
      body: JSON.stringify({
        jobs: [{ absolute_url: 'https://job-boards.greenhouse.io/unframe/jobs/11?utm_source=x', title: 'Engineer' }],
      }),
    };
  }, 'https://job-boards.greenhouse.io/unframe/jobs/11');
  assert.equal(ok.id, 'greenhouse:unframe');
  assert.equal(ok.jobs[0].url, 'https://job-boards.greenhouse.io/unframe/jobs/11');

  const failed = await collectBoardJobs(async () => ({ statusCode: 404, body: 'missing' }), 'https://jobs.lever.co/missing');
  assert.equal(failed.jobs, null);
  assert.equal(await collectBoardJobs(async () => {
    throw new Error('should not request a company page');
  }, 'https://example.com/careers'), null);
});

test('does not build a Workable board from the public jobs site', () => {
  assert.equal(boardFetchPlan('https://jobs.workable.com/view/oahNmg3CaKVm3LsNX9Fmgw/remote-engineer'), null);
  assert.equal(boardFetchPlan('https://example.com/careers'), null);
});
