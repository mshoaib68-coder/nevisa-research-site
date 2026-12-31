# Islamic studies catalog

## Refresh public metadata

Run from the site root with Python 3.10+, lxml and curl. Use a new staging directory outside the repo.

```sh
stage=$(mktemp -d)
python3 .github/scripts/refresh-catalog.py "$stage" --refresh
python3 .github/scripts/refresh-catalog.py "$stage"
```

The second invocation replays the staged public lists without downloading them. The importer groups by source ID or normalized author and title, keeps parallel routes where possible and discards incomplete records. A row is a catalog entry. Parallel routes are possible editions, without a guarantee of identical text. Review category changes, removals and representative title links before promoting the three catalog-?.json files to data/ and catalog-origins.json to .github/scripts/. Keep the raw/ cache outside the repository. Review curated additions in online-sources.json separately. Preserve published IDs when refreshing. Bump the asset version for any changed snapshot and match it in the public verifier.

Regenerate and check the site with the project's normal Node environment.

```sh
node .github/scripts/render-library.cjs
node .github/scripts/render-library-seo.cjs --check
node .github/scripts/audit-site.cjs
node .github/scripts/browser-smoke.cjs
```

Use a PR and check the deployed bytes after merge. Running the collector never publishes a change. No user queries, private channel records, paid assets or book files are part of this collection.

## Coverage

Public list URLs and incremental counts are recorded in catalog-origins.json. The curated set includes 18 works identified with Swarmholler in the Project Gutenberg metadata and manually checked against the publisher pages. The general discovery database stays outside the site. The English concordance contains chapter references and word counts for two works. Tanzil's unmodified Quran file includes the attribution and terms. Keep the original file and visible attribution together. Text lookup is separate from catalog counts.
