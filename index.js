'use strict';

const fs = require('fs');

const async = require('async');

const config = require('./lib/config');
const { getIssues, getIssue } = require('./lib/swlw-fetch');
const { writeIssuesRss, writeIssueRss } = require('./lib/swlw-rss');
const { generateHtmlDirectory } = require('./lib/html');

/**
 * Main function.
 *
 * @returns {Promise<void>}
 */
const main = async () => {
  const issues = await getIssues();

  // If this is a Netlify build, short circuit if we don't need to build
  if (process.env.NETLIFY && process.env.INCOMING_HOOK_URL) {
    // url-exist is ESM-only (with top-level await), so it can't be require()d
    const { default: urlExist } = await import('url-exist');
    const exists = await urlExist(`${process.env.URL}/${issues[0].filename}`);
    if (exists) {
      // TODO: find a better way to not cause a build failure due to missing output
      return;
    }
  }

  writeIssuesRss(issues);

  const latestPosts = await getIssue(issues[0]);
  writeIssueRss(issues[0], latestPosts, 'latest.rss');

  await async.eachLimit(issues, 5, async (issue) => {
    const posts = await getIssue(issue);
    writeIssueRss(issue, posts);
  });

  const calibreRecipe = 'calibre.recipe';
  fs.copyFileSync(calibreRecipe, `${config.outputDir}/${calibreRecipe}`);

  generateHtmlDirectory(issues);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
