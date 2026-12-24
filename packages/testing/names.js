const { createHash } = require('node:crypto');
const { resolve } = require('node:path');

const adminUrl =
  process.env.TEST_DATABASE_ADMIN_URL ??
  'postgresql://stallfront:stallfront@127.0.0.1:5460/postgres';

// Two checkouts on one machine must not drop each other's test databases.
const checkout = createHash('sha256').update(resolve(__dirname, '../..')).digest('hex').slice(0, 8);
const prefix = `sf_test_${checkout}`;

function databaseUrl(name) {
  const url = new URL(adminUrl);
  url.pathname = `/${prefix}_${name}`;
  return url.toString();
}

module.exports = { adminUrl, databaseUrl, prefix };
