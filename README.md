# Job Link Extractor

Apify Actor that opens career pages and saves the job posting links it finds.

Each result has the job link, the link text, and the page where the link was found. The crawl follows career indexes, pagination, and applicant-tracking boards. Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Workable, BambooHR, Rippling, Recruitee, Personio, and Breezy boards are read from their public job APIs, so every posting on that board is saved even when the page itself is drawn in the browser. Other pages are read from their HTML, including links hidden in scripts and JSON-LD `JobPosting` entries.

## Run a test

```bash
npm install
npm test
```

## Deploy on Apify

Install the [Apify CLI](https://docs.apify.com/cli/), then from this folder:

```bash
apify login
apify push
```

`apify push` creates the Actor on [Apify](https://apify.com/) and builds it. In the Apify console, open the Actor, put career-page URLs in **Career pages**, and run it. The job links are in the dataset.

You can also connect this GitHub repository in the Apify console under **Source**, type **Git repository**. A push to `main` rebuilds the Actor.
