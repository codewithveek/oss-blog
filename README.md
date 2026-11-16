# Penstack - Modern Blog Platform

Penstack is a modern, clean, and customizable blog platform built with Next.js, featuring robust analytics, user management, and content creation capabilities.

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
