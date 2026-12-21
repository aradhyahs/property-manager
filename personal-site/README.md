# First Principles — personal website

A plain static site: no build step, no framework. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Files
- `index.html` – home page: intro + latest essays + email sign-up
- `archive.html` – every essay, newest first
- `about.html` – about you
- `posts/*.html` – one file per essay (copy an existing one to start a new post)
- `css/style.css` – the whole design (colours and fonts are variables at the top; dark mode is automatic)
- `feed.xml` – RSS feed; replace `firstprinciples.example` with your real domain

## Adding a post
1. Copy a file in `posts/`, rename it, and change the title, date and body.
2. Add it to the top of the list in `index.html` and `archive.html`, and to `feed.xml`.

## Hosting
Any static host works (GitHub Pages, Cloudflare Pages, Netlify). Point your domain at it once you have registered it.

The sign-up form only shows a thank-you message for now; connect it to a newsletter provider (Buttondown, Substack, ConvertKit, etc.) to collect emails.
