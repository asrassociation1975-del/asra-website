ASRA website, deployable project

Upload everything in this folder to the web root (GitHub Pages, or your tech partner's host).

Before launch
1. Domain: the build uses https://www.asrassociation.org in canonical links, the sitemap and structured data. Replace it with the real domain (search for it, or change SITE in build.py and rebuild).
2. Forms: paste the Formspree form URL into window.ASRA_FORM_ENDPOINT near the top of assets/app.js.
3. Forum and Jobs: both are review demos that use sample data in the visitor's browser. Do not launch them until the hosted database is connected.
4. Add real board headshots, the full blog post and the resource links.
5. Submit sitemap.xml in Google Search Console and Bing Webmaster Tools after launch.

Notes
Pages use clean addresses such as /events/. The forum page is set to noindex.
