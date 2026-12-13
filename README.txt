ASRA website, deployable project

Upload everything in this folder to the web root (GitHub Pages, or your tech partner's host).

Before launch
1. Domain: pages use https://www.asrassociation.com in canonical links and sitemap.xml. Replace it with the real domain, and add a file named CNAME containing the domain if you publish on GitHub Pages.
2. Contact forms: paste the Formspree form URL into window.ASRA_FORM_ENDPOINT near the top of assets/app.js.
3. Sign in and Member Forum: create a free Supabase project, run supabase/schema.sql in its SQL editor, then paste the Project URL and anon key into assets/config.js. Until then the sign in page shows a "not turned on yet" notice. The forum also stores photos in a public Supabase storage bucket named forum-images, which the same schema file creates. Until Supabase is connected the forum shows the welcome thread and asks visitors to sign in.
4. Jobs page: still a review demo that keeps sample data in the visitor's browser. Do not launch it until it is connected to the same database.
5. Files still pointing at the old Odoo site: the NAIC report (Data Resources Hub) and the additional events list (Upcoming Industry Events). Upload both files and update those two links before the old site is shut off.
6. Hero photo: save the brick wall photo as assets/images/Hero.jpg and it appears behind the home page title automatically.
7. Upcoming Industry Events and the DMEC webinar list 2025 dates carried over from the old site. Update them.
8. Submit sitemap.xml in Google Search Console and Bing Webmaster Tools after launch.

Notes
Pages use clean addresses such as /events/. Every link opens in a new tab.

Google Analytics in the Board Desk (Website Analytics tab)
The tab shows Google Analytics 4 numbers (property ASRA Website, ID 569543690) next to ASRA's own counts. The browser never sees the Google key: a Supabase Edge Function named desk-ga signs in to Google as the service account asraga@asra-analytics-517617.iam.gserviceaccount.com, checks that the caller is a signed in board member, and returns summary numbers only. Results are saved for 15 minutes in the ga_cache table to stay well inside Google's limits.

One time setup
1. In Google Cloud (project ASRA Analytics), open IAM and Admin, Service Accounts, asraga, Keys, Add key, Create new key, JSON. A key file downloads. Keep it private and never put it in this project or in a chat.
2. In Supabase, open Edge Functions, Secrets, and add a secret named GA_SA_KEY. Paste the whole contents of the key file as the value. (Optional: a secret named GA_PROPERTY_ID if the property ever changes. It defaults to 569543690.)
3. In the Supabase SQL editor, run supabase/ga-cache.sql once.
4. Deploy the function from this project folder with the Supabase command line tool: supabase functions deploy desk-ga --no-verify-jwt
   Or, in the Supabase dashboard, open Edge Functions, create a function named desk-ga, paste in supabase/functions/desk-ga/index.ts, turn off "Verify JWT" (the function does its own board member check), and deploy.
5. Delete the downloaded key file from your computer once the secret is saved.
Until these steps are done, the tab shows "Google Analytics is not connected yet" and everything else keeps working.

Rotating the key (about once a year, or right away if the key may have been seen by anyone)
1. In Google Cloud, create a new JSON key for asraga (step 1 above).
2. In Supabase, edit the GA_SA_KEY secret and replace the value with the new file contents. No redeploy is needed.
3. Open the Website Analytics tab and confirm the Google numbers load (wait up to 15 minutes, or until the saved results expire).
4. In Google Cloud, delete the old key under asraga, Keys. Then delete the new key file from your computer.

If the tab says Google refused access, check that asraga still has the Viewer role in Google Analytics (Admin, Property access management) and that the Google Analytics Data API is still enabled in the ASRA Analytics project.
