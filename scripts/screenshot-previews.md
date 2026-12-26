# Product screenshot previews

The CLI uses Node 24.2+ and the project's installed Sharp dependency. It reads public screenshots anonymously from the fixed WishMeteor origin, rejects redirects and private responses, and writes files only to a local directory. No Cloudflare credentials are needed by the CLI.

## Produce a preview set

Use a Wrangler JSON array from a read-only query of public catalog entries. The minimal columns are shown below.

```sql
SELECT slug, published_at,
       json_object('slug', slug, 'approved', json('true'),
                   'status', status,
                   'coverImage', json_extract(content_json,'$.coverImage')) AS content_json
FROM managed_tools
WHERE approved=1 AND status!='archived'
ORDER BY published_at DESC, slug ASC;
```

```sh
node scripts/prepare-screenshot-previews.mjs output/public-catalog.json output/previews 12
```

The optional limit selects the first N newest projects before skipping entries without a local uploaded screenshot. It defaults to 12. Choose an empty output directory for a new review. Each successful run writes the following files.

- `manifest.json` lists original key, HTTP ETag, original bytes and variant keys, byte sizes and dimensions per project.
- `<original-key>` is a local copy for visual QA.
- `previews/v1/<original-key>/<source-etag>/320.webp` and `640.webp` are metadata-stripped WebP files. The source ETag has its enclosing quotes removed. Sharp applies rotation and preserves the aspect ratio without enlarging smaller sources.

## Stage and verify

Use only the manifest's variant keys when populating an isolated bucket. Keep each key intact and set HTTP content type to `image/webp`. Do not upload the manifest or overwrite any originals. A production upload is a separate action requiring authorization. Generate more previews after new listings or original replacements, using the new public export.

Request the original URL, then append `?w=320` or `?w=640`. Check the MIME type, image width, ETag and byte size. A missing preview returns the original. Replacing the source changes the selected key. For an archived, hidden or detached cover, anonymous GET and HEAD must return 404 even with a previously valid If-None-Match value. The original owner can still view a private original under the existing account rules.

Rollback for a specific preview consists of removing only the derived key from the manifest. The original remains available under its existing access rules. Never expose the bucket as a public static origin. Both previews and originals must use the Worker visibility check.
