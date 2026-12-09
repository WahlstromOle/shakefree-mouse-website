# ShakeFree Mouse website

The website for ShakeFree Mouse, at https://shakefreemouse.com. Built with [Astro](https://astro.build) and hosted free on Cloudflare (a Worker called `shakefreemouse` in the Cloudflare dashboard, set up by `wrangler.jsonc`; the only server code is the activate helper below). Every change that reaches `main` on GitHub is built and published by Cloudflare within a couple of minutes; see each build under the project's **Deployments** in Cloudflare.

## Where things are

| File | Address | What it is |
|---|---|---|
| `src/pages/index.astro` | `/` | Home: the story, how it helps, live demo, plans, Microsoft Store and Buy |
| `src/pages/activate.astro` | `/activate` | Freemius sends buyers here after paying. The page gets the key from the activate helper, opens the app with `shakefree://activate?key=...`, shows the key with a Copy button, and helps people who haven't installed the app yet. If anything fails, it explains how to use the key from the purchase email |
| `src/pages/support.astro` | `/support` | Help & contact (for the Microsoft Store listing) |
| `src/pages/privacy.astro` | `/privacy` | Privacy policy (for the Microsoft Store listing) |
| `src/pages/terms.astro` | `/terms` | Terms & refunds (no refunds, because of the free trial) |
| `src/pages/blog.astro` | `/blog` | "Start here" (featured articles), then a shelf per topic with its 4 newest guides; filled in by itself |
| `src/pages/topics/[topic].astro` | `/topics/<id>` | One page per topic listing all its guides (only topics that have articles) |
| `src/topics.ts` | | The four topics: Computer and phone setup, Tools and devices, About tremor, Everyday life |
| `src/content/blog/*.md` | `/<file name without the date>` | The articles, one Markdown file each, named `YYYY-MM-DD-name.md` so they sort by date |
| `src/pages/[slug].astro` | | The page layout every article uses (topic link, photo, text, Download/Buy box, Related guides) |
| `src/pages/sitemap.xml.ts` | `/sitemap.xml` | The page list for search engines; articles are added by themselves |
| `src/layouts/Base.astro` | | The top menu, footer and `<head>` shared by every page: change them here only |
| `src/links.ts` | | The Microsoft Store and Freemius checkout links used by every button |
| `public/style.css` | | Shared look (the app's blue on white, light mode only) |
| `public/anim.js` | | Calm entrance animations on the home page (off when Windows animations are off) |
| `public/images/` | | Photos; `share.jpg` is the picture shown when the site is shared |
| `public/icon.svg`, `public/fonts/` | | The logo (white pointer between shake waves on a blue square with rounded corners, 14% radius as in the app) and the Figtree font, hosted here so no outside files are loaded |
| `public/robots.txt` | | Keeps `/activate` out of search results |
| `worker/activate.js` | `/api/activate` | The activate helper, the only server code: checks that a purchase really comes from Freemius and fetches its key. `npm test` tests it (`worker/activate.test.js`) |
| `wrangler.jsonc` | | Tells Cloudflare to publish the finished pages from `dist/` and run the activate helper |

## Adding an article

1. Add a Markdown file to `src/content/blog/`, starting with its publish date, e.g. `2026-12-01-essential-tremor-computer.md`. The name without the date becomes the address: `shakefreemouse.com/essential-tremor-computer`. Keep the date in the name the same as the `date` inside the file.
2. Start it with the details between `---` lines, copied from `2026-10-25-mouse-hand-tremor.md` (title, description, summary, keyword, topic, date, readTime, image and its size and description, lead). `topic` is one of `computer-setup`, `tools-and-devices`, `about-tremor`, `everyday-life`. `featured: true` puts it in "Start here" (keep that to about 3). `draft: true` keeps it unpublished. Put a title containing a colon in quotes.
3. Write the text in Markdown: `## Heading`, `- list item`, `**bold**`, `[link text](/page-address)`.
4. Put its photo in `public/images/`.

The Blog page, its topic shelf and topic page, Related guides, the sitemap and the article's page are all made from that file. Don't put prices in articles; link to the home page's pricing instead.

## Trying it on this PC

- `npm run build` builds the site into `dist/`.
- `npm run dev` shows it at http://localhost:4321 and updates as files change.

## Things to change later

- **Microsoft Store link** and the **Freemius checkout links** (product 47600, plan 83815) are in `src/links.ts`: `BUY` (all three choices, Yearly preselected) for the Buy now buttons, and one link per choice for the Choose Monthly / Yearly / Lifetime buttons.
- **Prices** (Monthly $5, Yearly $42, Lifetime $65, plus VAT where it applies) appear on the home page (plan cards and the hidden product data for Google) and in the terms. If they change, update both.
- **Activation page must stay private**: it must never get analytics, outside fonts or other outside files, because it shows the licence key. This is also why the font is hosted on the site.

## Freemius and the activate helper

After paying, Freemius sends the buyer to `https://shakefreemouse.com/activate` with purchase details and a signature, but not the key. The helper checks the signature and fetches the key, for which it needs two secrets. They live only in Cloudflare, never in this project or in a chat.

**Entering the two secrets** (once; Cloudflare only allows it after the helper has been published):

1. In Freemius, open the product **ShakeFree Mouse** → **Settings** → the **API & Keys** tab. You need the **Secret Key** (starts with `sk_`) and the **API Bearer Authorization Token**.
2. In another tab, open dash.cloudflare.com → **Workers & Pages** → **shakefreemouse** → **Settings** → **Variables and Secrets** → **Add**.
3. Type: **Secret**. Name: `FREEMIUS_SECRET_KEY`. Value: paste the Secret Key.
4. Add another. Type: **Secret**. Name: `FREEMIUS_API_TOKEN`. Value: paste the API Bearer Authorization Token.
5. Click **Deploy**. Add them under the Worker's own settings, not under "Build".

**Setting the redirect:** in Freemius, **Plans** → **Customization** → switch on **Redirect Checkout to a custom URL** and enter exactly `https://shakefreemouse.com/activate` (no `www`, no `/` at the end, no `.html`). The address is part of the signature, so any difference makes the check fail. It is also written in `worker/activate.js`.

If a secret is missing or wrong, nothing breaks: buyers see how to use the key from their email.

## Domain settings

shakefreemouse.com is registered at GoDaddy (renew it there), but its settings (DNS) are managed by Cloudflare: GoDaddy points to Cloudflare's nameservers. In Cloudflare, under the domain's **DNS → Records**, keep the `google-site-verification` TXT record (Google Search Console) and the `_dmarc` record. The site itself is connected under the Worker's **Domains** tab (shakefreemouse.com and www). Keep Cloudflare's **Web Analytics** and **Bot Fight Mode** switched off: they would add scripts or cookies to every page, including the activation page.
