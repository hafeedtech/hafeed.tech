# Security policy

## Reporting a vulnerability

Write to **contact@hafeed.tech**. Please do not open a public issue or pull
request for it: that would show the flaw to everyone before it is fixed.

A useful report says what is affected (a URL of the site, or a file of this
repository), how to reproduce it, and what someone could do with it.

## Scope

- The code of this repository, on the `main` branch: it is the only version
  that is deployed, and the only one that gets fixes.
- The site hafeed.tech as it is served.

The site is static: a Cloudflare Worker with no server code serves the files
built from this repository. It has no account, no form and no database.

Not in scope:

- the services the site relies on: Cloudflare (hosting), Umami (audience measurement), Google Fonts and Wikimedia Commons (photos). Report a flaw in one of them to
  its owner;
- anything that degrades the site for its visitors: denial of service, or
  automated scans at a high rate.
