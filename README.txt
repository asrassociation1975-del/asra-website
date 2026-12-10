ASRA website, deployable project

Upload everything in this folder to the web root (GitHub Pages, or your tech partner's host).

Before launch
1. Domain: pages use https://www.asrassociation.com in canonical links and sitemap.xml. Replace it with the real domain, and add a file named CNAME containing the domain if you publish on GitHub Pages.
2. Contact forms: paste the Formspree form URL into window.ASRA_FORM_ENDPOINT near the top of assets/app.js.
3. Sign in and Fino’s Member Forum: create a free Supabase project, run supabase/schema.sql in its SQL editor, then paste the Project URL and anon key into assets/config.js. Until then the sign in page shows a "not turned on yet" notice. The forum also stores photos in a public Supabase storage bucket named forum-images, which the same schema file creates. Until Supabase is connected the forum shows the welcome thread and asks visitors to sign in.
4. Jobs page: still a review demo that keeps sample data in the visitor's browser. Do not launch it until it is connected to the same database.
5. Files still pointing at the old Odoo site: the NAIC report (Data Resources Hub) and the additional events list (Upcoming Industry Events). Upload both files and update those two links before the old site is shut off.
6. Hero photo: save the brick wall photo as assets/images/Hero.jpg and it appears behind the home page title automatically.
7. Upcoming Industry Events and the DMEC webinar list 2025 dates carried over from the old site. Update them.
8. Submit sitemap.xml in Google Search Console and Bing Webmaster Tools after launch.

Notes
Pages use clean addresses such as /events/. Every link opens in a new tab.
