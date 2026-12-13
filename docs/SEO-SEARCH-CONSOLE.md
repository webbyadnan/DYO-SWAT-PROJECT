# SEO and Google Search Console

The production site uses `https://youthaffairsswat.com` as its canonical origin.

## Files and endpoints

- `https://youthaffairsswat.com/robots.txt` controls crawler access and advertises the sitemap.
- `https://youthaffairsswat.com/sitemap.xml` is the only sitemap URL that needs to be submitted to Google Search Console.
- `https://youthaffairsswat.com/sitemap-pages.xml` lists stable public pages.
- `https://youthaffairsswat.com/api/public/sitemap.xml` automatically lists every published opportunity, program and event from Supabase.

Application, registration, status, mentorship, interviewer and administrator routes are excluded from the sitemap and return `noindex` directives. A hidden or protected route is secured by authentication and authorization; `robots.txt` is not treated as a security control.

## Verify the site in Google Search Console

The recommended method is a **Domain property**:

1. Open Google Search Console and choose **Add property**.
2. Select **Domain** and enter `youthaffairsswat.com` without `https://` or a path.
3. Copy Google's TXT record into the DNS provider for the domain.
4. Wait for DNS propagation, then select **Verify**.

For a **URL-prefix property**, enter `https://youthaffairsswat.com/`. Choose the HTML tag method and copy only the value inside the tag's `content="..."` attribute. Save it in **Admin → Site settings → SEO and website settings → Search & social → Google Search Console verification code**. Domain verification by DNS is preferred because it covers every protocol and subdomain without relying on page markup.

## Submit the sitemap

1. Open the verified Search Console property.
2. Select **Sitemaps** under **Indexing**.
3. Enter `sitemap.xml` in the sitemap field.
4. Select **Submit**.
5. Confirm the status becomes **Success**. Google may take time to crawl and index the URLs.

Do not submit the child sitemap files separately unless troubleshooting. The root sitemap index already includes them.

## First indexing checks

Use **URL inspection** for these representative URLs and request indexing after the production deployment succeeds:

- `https://youthaffairsswat.com/`
- `https://youthaffairsswat.com/opportunities`
- `https://youthaffairsswat.com/events`
- `https://youthaffairsswat.com/services`
- `https://youthaffairsswat.com/about`

Run Google's Rich Results Test against the homepage and one dated event. The homepage exposes organization and website structured data; eligible event pages expose event structured data only when a start date and venue exist.

## Maintenance

- Manage the default SEO title, description, keywords, social image and verification value from the administrator site settings.
- Publishing a new opportunity, program or event automatically adds it to the dynamic sitemap.
- Keep page titles descriptive and media alt text factual.
- Run `npm run check:seo` before release.
