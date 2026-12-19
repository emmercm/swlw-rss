'use strict';

const cheerio = require('cheerio');
const fetch = require('make-fetch-happen');

/**
 * Fetch a URL and return a Cheerio object.
 *
 * @param {string} url
 * @returns {Promise<*>}
 */
exports.fetchHtml = async (url) => {
  // Retry transient network errors (e.g. ECONNRESET) and 5xx responses with backoff
  const res = await fetch(url, {
    retry: {
      retries: 5,
      minTimeout: 1000,
      maxTimeout: 30000,
    },
  });
  if (!res.ok) {
    throw new Error(`request to ${url} failed: ${res.status} ${res.statusText}`);
  }
  const body = await res.buffer();
  return cheerio.load(body);
};
