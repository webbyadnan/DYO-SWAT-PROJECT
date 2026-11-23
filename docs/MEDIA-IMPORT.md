# Official media import workflow

The media importer stages public-facing DYO Swat media in ImageKit without publishing it. The ImageKit private key is read only by the local/server script and never enters React, a manifest, logs or committed files.

## Current import

On 23 November 2026, the latest 56 high-resolution photos available from the official [DYO Swat Facebook page](https://www.facebook.com/dyoswat) photo feed were imported into:

```text
/dyo-swat/facebook-import/2026-11-23
```

Every asset has the tags `dyo-swat`, `facebook-import` and `review-required`. All 56 files are also registered in hosted Supabase as draft `media_assets`, so they can be reviewed in the protected Admin Media library. This is a staged editorial collection, not a complete historical Facebook archive. Local source/result manifests are ignored because they contain workstation paths.

## Review before publication

For each asset, an administrator must:

1. Confirm it belongs to the official DYO Swat page and choose the correct event, program or news item.
2. Check whether identifiable people, especially minors, may be shown publicly.
3. Write accurate alt text, caption and credit; do not rely on Facebook's generated description.
4. Choose its usage location and gallery/album.
5. Mark it publish-ready only after those checks.

## Reusable import command

Create an ignored manifest with `path`, `sourceUrl` and provisional `altText` for each item, then run:

```bash
node --env-file=.env.local scripts/import-media-to-imagekit.mjs --manifest media-imports/source.json --output media-imports/results.json --folder /dyo-swat/facebook-import/YYYY-MM-DD
```

The script accepts JPG, PNG and WebP files from 50 KB through 15 MB, applies review tags and writes a safe result manifest. To register successful uploads as draft database records, run the server-only idempotent companion command:

```bash
node --env-file=.env.local scripts/register-imagekit-import.mjs --manifest media-imports/results.json
```

Assets remain draft until their metadata is reviewed through the protected Admin Media screen, where audit and publication rules are enforced.
