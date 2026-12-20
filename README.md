# Penstack - Modern Blog Platform

Penstack is a modern, clean, and customizable blog platform built with Next.js, featuring robust analytics, user management, and content creation capabilities.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Flucky-victory1%2Fnextjs-chakra-blog&env=DB_NAME,DB_PORT,DB_USER_NAME,DB_USER_PASS,DB_HOST,DB_SSL_CONFIG,R2_ACCOUNT_ID,R2_BUCKET,R2_ACCESS_KEY_ID,R2_SECRET_ACCESS_KEY,R2_PUBLIC_URL,NEXTAUTH_URL,NEXTAUTH_SECRET,GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET,ADMIN_EMAIL,ADMIN_PASSWORD,NEXT_PUBLIC_SITE_URL,CRON_SECRET,ENCRYPTION_KEY&envDescription=Required%20values%20for%20Penstack.%20Set%20NEXTAUTH_URL%20and%20NEXT_PUBLIC_SITE_URL%20to%20your%20deployment%20origin%20(e.g.%20https%3A%2F%2Fyour-app.vercel.app).%20Optional%3A%20NEXT_PUBLIC_BASE_PATH%20(e.g.%20%2Fblog).&envLink=https%3A%2F%2Fgithub.com%2Flucky-victory1%2Fnextjs-chakra-blog%2Fblob%2Fmain%2F.env.example&project-name=penstack-blog&repository-name=penstack-blog)

The button clones the repo and prompts for the required environment variables (see [`.env.example`](.env.example)). After deploy:

1. Set `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL` to the real deployment URL (e.g. `https://your-app.vercel.app`, or `https://example.com` when using a base path). If you serve under a sub-path, also set `NEXT_PUBLIC_BASE_PATH` (e.g. `/blog`) and redeploy.
2. In Google Cloud Console, add the OAuth redirect URI for this deployment: `https://<your-origin><NEXT_PUBLIC_BASE_PATH>/api/auth/callback/google` (e.g. `https://your-app.vercel.app/api/auth/callback/google`, or `https://example.com/blog/api/auth/callback/google` when `NEXT_PUBLIC_BASE_PATH=/blog`).
3. Run the database setup against your production DB: `pnpm db:migrate-published-at` (only for DBs with existing posts), then `pnpm db:push`, then `pnpm db:seeds`.
4. Schedule the jobs with cron-job.org (or any scheduler) using `Authorization: Bearer <CRON_SECRET>`: `GET/POST /api/schedules/auto-publish` every 5 minutes, and `GET/POST /api/schedules/daily-posts-views` once a day.
5. Configure the R2 bucket CORS rule to allow uploads from your dashboard origin, and confirm `R2_PUBLIC_URL` serves media publicly.

## 🌟 Features

### Content Management

- Rich text editor with TipTap integration
- Markdown support
- Dynamic table of contents generation
- Post categorization and tagging
- Draft and publishing workflow
- Reading time calculation

### Analytics

- Comprehensive post view tracking
- User engagement metrics
- Device and browser analytics
- Geographic tracking
- Weekly/monthly growth statistics
- Customizable date range analytics
- Integration with Mixpanel, Google Analytics, and Google Tag Manager

### User Management

- Role-based access control
- Permission system
- User authentication (NextAuth.js)
- Email verification
- Profile management

### Technical Features

- Server-side rendering with Next.js
- TiDB (MySQL compatible) database with Drizzle ORM
- TypeScript support
- API rate limiting
- Secure encryption handling
- Responsive design with Chakra UI
- Real-time data updates with React Query


## 🛠️ Project Structure

```
src/
├── app/              # Next.js app directory
├── components/       # React components
├── db/              # Database schemas and config
├── lib/             # Utility libraries
├── utils/           # Helper functions
└── types/           # TypeScript definitions
```

## 🧭 Hosting under a sub-path

The blog can live at a path of another site, e.g. `example.com/blog`, without
touching the site's other routes.

1. Set the base path and the public origin, then build:

   ```env
   NEXT_PUBLIC_SITE_URL=https://example.com
   NEXT_PUBLIC_BASE_PATH=/blog
   ```

   The base path is applied at build time; rebuild after changing it. Pages,
   API routes, sign-in, emails, feeds and Markdown URLs all move under `/blog`.
   `NEXTAUTH_URL` is derived automatically unless you set it yourself (it must
   then include the base path: `https://example.com/blog/api/auth`).

2. Forward `/blog` from the main site to this app, keeping the path. For
   example, in the main site's `next.config.js`:

   ```js
   async rewrites() {
     return [
       { source: "/blog", destination: "https://blog-app.example.net/blog" },
       { source: "/blog/:path*", destination: "https://blog-app.example.net/blog/:path*" },
     ];
   }
   ```

   or with nginx:

   ```nginx
   location /blog/ { proxy_pass http://blog-app:3000; proxy_set_header Host $host; }
   ```

   Requests outside `/blog` never reach the blog, so the rest of the site is
   unaffected.

## 🤖 Markdown for AI agents

Every public page has a Markdown version, so assistants such as Claude can
read articles without parsing HTML (the [llms.txt](https://llmstxt.org)
convention):

| Request | Returns |
| --- | --- |
| `/<permalink>.md`, e.g. `/blog/careers/my-post.md` | The article as Markdown with front matter (title, author, dates, URL, tags) |
| Any page URL with `Accept: text/markdown` | The same Markdown at the normal URL |
| `/llms.txt` | An index of the blog with links to every article's Markdown |
| `/index.md`, `/articles.md`, `/category/<slug>.md` | Listings as Markdown |

Only published, public posts are exposed. Markdown responses send
`Vary: Accept`, a canonical `Link` header pointing at the HTML page, and
`X-Robots-Tag: noindex`, so search engines keep indexing the HTML version.
Article pages advertise their Markdown twin with
`<link rel="alternate" type="text/markdown">`.

## 🌱 Sample content

`pnpm db:seed-demo` adds removable demo articles, authors and comments to the
database in your env files (`.env.local` takes precedence over `.env`, as in
Next.js). `pnpm db:seed-demo --remove` deletes them again.
