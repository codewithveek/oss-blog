/**
 * Demo content for local development and design work: categories, tags,
 * three authors, nine published articles with covers, and a few comments.
 *
 *   pnpm db:seed-demo           add the demo content (safe to re-run)
 *   pnpm db:seed-demo --remove  delete everything this script created
 *   DEMO_ADMIN_PASSWORD=… pnpm db:seed-demo   also create admin@demo.penstack.dev
 *
 * Every demo record is identifiable (authors use @demo.penstack.dev emails,
 * media sit in the "demo" folder), so removal never touches real content.
 * Requires the base seed (`pnpm db:seeds`) to have created roles first.
 */
import "./load-env";
import { and, eq, inArray, like } from "drizzle-orm";
import { db } from "../src/db";
import {
  categories,
  comments,
  medias,
  newsletterSubscribers,
  posts,
  postTags,
  roles,
  tags,
  users,
} from "../src/db/schemas";
import bcrypt from "bcryptjs";
import { calculateReadingTime, IdGenerator, stripHtml } from "../src/utils";

const DEMO_EMAIL_DOMAIN = "demo.penstack.dev";
const DEMO_FOLDER = "demo";

const demoCategories = [
  { name: "Careers", slug: "careers" },
  { name: "Remote Work", slug: "remote-work" },
  { name: "Engineering", slug: "engineering" },
  { name: "Design", slug: "design" },
];

const demoTags = [
  { name: "Interviews", slug: "interviews" },
  { name: "Productivity", slug: "productivity" },
  { name: "Teams", slug: "teams" },
  { name: "Writing", slug: "writing" },
  { name: "Frontend", slug: "frontend" },
  { name: "Accessibility", slug: "accessibility" },
];

const demoAuthors = [
  {
    name: "Olivia Rhye",
    username: "olivia",
    title: "Senior Editor",
    bio: "Writes about careers, hiring and the habits of people who do great work.",
    avatar: "https://i.pravatar.cc/240?img=47",
  },
  {
    name: "Phoenix Baker",
    username: "phoenix",
    title: "Staff Engineer",
    bio: "Builds web platforms and writes about the craft of shipping them.",
    avatar: "https://i.pravatar.cc/240?img=12",
  },
  {
    name: "Lana Steiner",
    username: "lana",
    title: "Product Designer",
    bio: "Designs interfaces for complicated workflows and writes about why they work.",
    avatar: "https://i.pravatar.cc/240?img=32",
  },
];

type DemoPost = {
  title: string;
  slug: string;
  summary: string;
  category: string;
  author: string;
  tags: string[];
  daysAgo: number;
  image: string;
  imageAlt: string;
  sections: { heading: string; body: string[] }[];
  quote?: string;
  list?: string[];
};

const demoPosts: DemoPost[] = [
  {
    title: 'How to Answer "What Can You Contribute to This Company?"',
    slug: "what-can-you-contribute-to-this-company",
    summary:
      'There\'s a good chance you\'ll be asked something along the lines of "What can you contribute to this company?" in your next job interview.',
    category: "careers",
    author: "olivia",
    tags: ["interviews"],
    daysAgo: 2,
    image: "interview-desk",
    imageAlt: "A candidate smiling during a video interview at a bright desk",
    quote:
      "The best you can do is to focus on your past successes and how they relate to what the company and job calls for.",
    list: [
      "Research the company's goals before the interview",
      "Pick two or three achievements that map to those goals",
      "Quantify the outcome of each one",
    ],
    sections: [
      {
        heading: "What employers want to know",
        body: [
          "The hiring manager wants to determine whether or not you are the right candidate, and whether your skills and related experience are sufficient to do the job.",
          "An interviewer needs to assess whether or not you'll be able to help them accomplish their goals if hired. So when they ask about your contributions, they are looking for specific examples from your previous job that show you aren't opposed to hard work and have the skills required to succeed.",
        ],
      },
      {
        heading: "How to answer the question",
        body: [
          "This is one of the most common behavioral interview questions. The best way to answer behavioral questions is to give concrete examples of what you have accomplished in previous roles and how they relate to the potential employer's goals.",
          "Behavioral questions are designed to tease out who you are, your best skills, and how you approach difficult situations. The idea is that past behavior can often predict future behavior.",
        ],
      },
      {
        heading: "Conclusion",
        body: [
          "Prepare a short list of concrete examples, practise saying them out loud, and connect each one back to what the role needs. Specific beats impressive every time.",
        ],
      },
    ],
  },
  {
    title: "Interviewing without the stress",
    slug: "interviewing-without-the-stress",
    summary:
      "Job interviews don't have to be so stressful if you practice and prepare. Here is a routine that works.",
    category: "careers",
    author: "olivia",
    tags: ["interviews", "productivity"],
    daysAgo: 6,
    image: "meeting-room",
    imageAlt: "Two people talking across a table in a meeting room",
    list: [
      "Write down the five questions you dread most",
      "Answer each one aloud, then trim it to ninety seconds",
      "Record yourself once and listen back",
    ],
    sections: [
      {
        heading: "Why preparation lowers anxiety",
        body: [
          "Most interview nerves come from uncertainty. You don't know what will be asked, so your mind fills the gap with worst cases.",
          "Preparation replaces that uncertainty with rehearsed material. You won't predict every question, but you will have stories ready to adapt.",
        ],
      },
      {
        heading: "On the day",
        body: [
          "Arrive early, read your notes once, then put them away. Treat the conversation as a working session rather than an exam.",
        ],
      },
    ],
  },
  {
    title: "Work-life balance for remote teams",
    slug: "work-life-balance-for-remote-teams",
    summary:
      "Work, family, friends, hobbies, side hustles: remote workers juggle a lot. Boundaries make it sustainable.",
    category: "remote-work",
    author: "olivia",
    tags: ["productivity", "teams"],
    daysAgo: 11,
    image: "home-office",
    imageAlt: "A parent working on a laptop at home with a child nearby",
    quote:
      "Working from home only works when home still feels like home at the end of the day.",
    sections: [
      {
        heading: "Set a visible finish line",
        body: [
          "Without a commute, the workday has no natural end. Pick a stop time, share it with your team, and close the laptop when it arrives.",
          "A short shutdown ritual, such as writing tomorrow's first task, makes the transition easier and the next morning faster.",
        ],
      },
      {
        heading: "Make availability explicit",
        body: [
          "Remote teams spread across time zones need clear norms for response times. Agree on what is urgent and what can wait until tomorrow.",
        ],
      },
    ],
  },
  {
    title: "Async communication that actually works",
    slug: "async-communication-that-works",
    summary:
      "Fewer meetings, clearer decisions. A practical guide to writing updates your remote team will read.",
    category: "remote-work",
    author: "phoenix",
    tags: ["teams", "writing"],
    daysAgo: 15,
    image: "laptop-notes",
    imageAlt: "A laptop and a notebook with handwritten notes on a wooden desk",
    list: [
      "Lead with the decision or the question",
      "Say what you need and by when",
      "Link to context instead of pasting it",
    ],
    sections: [
      {
        heading: "Write for the reader who skims",
        body: [
          "Most people read updates between other tasks. Put the decision or request in the first sentence so it survives a quick scan.",
          "Everything after that is supporting detail for the people who need it.",
        ],
      },
      {
        heading: "Close the loop",
        body: [
          "When a thread reaches a decision, write it down where the team will find it again. Async only works if outcomes are as visible as discussions.",
        ],
      },
    ],
  },
  {
    title: "Shipping a design system in a small team",
    slug: "shipping-a-design-system-in-a-small-team",
    summary:
      "You don't need a platform team to have a design system. Start with tokens and three components.",
    category: "design",
    author: "lana",
    tags: ["frontend"],
    daysAgo: 20,
    image: "design-sketches",
    imageAlt: "Interface sketches spread across a desk",
    quote:
      "A design system is a set of decisions you only want to make once.",
    sections: [
      {
        heading: "Start with tokens",
        body: [
          "Colors, spacing, radii and type scales are the cheapest decisions to centralize and the most expensive to clean up later.",
          "Name tokens by purpose, not by value, so a theme can change the value without renaming anything.",
        ],
      },
      {
        heading: "Then three components",
        body: [
          "Button, input and card cover most screens. Build those well, document them in one page, and grow only when a real screen needs more.",
        ],
      },
    ],
  },
  {
    title: "Accessible forms, one field at a time",
    slug: "accessible-forms-one-field-at-a-time",
    summary:
      "Labels, errors and focus order: the small details that decide whether everyone can finish your form.",
    category: "design",
    author: "lana",
    tags: ["accessibility", "frontend"],
    daysAgo: 27,
    image: "form-ui",
    imageAlt: "A person filling in a form on a tablet",
    list: [
      "Every input has a visible label",
      "Errors say what went wrong and how to fix it",
      "Focus moves to the first error on submit",
    ],
    sections: [
      {
        heading: "Labels are not placeholders",
        body: [
          "Placeholder text disappears as soon as someone starts typing, taking the field's meaning with it. Keep a real label above the input.",
        ],
      },
      {
        heading: "Errors people can act on",
        body: [
          "\"Invalid input\" tells nobody anything. Say which rule failed and what a valid value looks like.",
          "Announce errors to assistive technology and move focus to the first one so keyboard users don't have to hunt.",
        ],
      },
    ],
  },
  {
    title: "Server components without the confusion",
    slug: "server-components-without-the-confusion",
    summary:
      "Where code runs, what it can touch, and how to decide which side of the boundary a component belongs on.",
    category: "engineering",
    author: "phoenix",
    tags: ["frontend"],
    daysAgo: 33,
    image: "code-screen",
    imageAlt: "Code on a monitor in a dark room",
    sections: [
      {
        heading: "Two environments, one tree",
        body: [
          "Server components render once on the server and send HTML. Client components ship JavaScript and can respond to the user.",
          "The question for each component is simple: does it need state, effects or browser APIs? If not, keep it on the server.",
        ],
      },
      {
        heading: "Passing data across the boundary",
        body: [
          "Props crossing from server to client must be serializable. Fetch on the server, pass plain data down, and keep functions on the side that defines them.",
        ],
      },
    ],
  },
  {
    title: "Writing code reviews people look forward to",
    slug: "writing-code-reviews-people-look-forward-to",
    summary:
      "Good reviews catch bugs and teach. Great reviews do both without making anyone dread the notification.",
    category: "engineering",
    author: "phoenix",
    tags: ["teams", "writing"],
    daysAgo: 41,
    image: "pair-programming",
    imageAlt: "Two developers looking at a laptop together",
    quote: "Review the change you were sent, not the one you would have written.",
    sections: [
      {
        heading: "Separate blockers from preferences",
        body: [
          "Label each comment. A reviewer who marks nits as nits lets the author fix what matters first and ship sooner.",
        ],
      },
      {
        heading: "Explain the why",
        body: [
          "A suggestion with a reason teaches; a suggestion without one only corrects. One sentence of context is usually enough.",
        ],
      },
    ],
  },
  {
    title: "The one-page portfolio",
    slug: "the-one-page-portfolio",
    summary:
      "Hiring managers spend minutes, not hours. Show three projects, the problem each solved, and your part in it.",
    category: "careers",
    author: "lana",
    tags: ["writing"],
    daysAgo: 48,
    image: "portfolio-desk",
    imageAlt: "A designer reviewing printed portfolio pages",
    list: [
      "The problem, in one sentence",
      "What you did, in your own words",
      "What changed because of it",
    ],
    sections: [
      {
        heading: "Fewer, better projects",
        body: [
          "Three well-explained projects beat ten thumbnails. Choose work that shows the range of problems you want to be hired for.",
        ],
      },
      {
        heading: "Make your role obvious",
        body: [
          "Most real work is collaborative. Say plainly which parts were yours so the reader doesn't have to guess.",
        ],
      },
    ],
  },
];

function renderContent(post: DemoPost) {
  const [first, ...rest] = post.sections;
  const blocks: string[] = [`<p>${post.summary}</p>`];
  if (post.quote) blocks.push(`<blockquote><p>${post.quote}</p></blockquote>`);
  const renderSection = (section: DemoPost["sections"][number]) =>
    `<h2>${section.heading}</h2>` +
    section.body.map((paragraph) => `<p>${paragraph}</p>`).join("");
  blocks.push(renderSection(first));
  if (post.list) {
    blocks.push(`<ul>${post.list.map((item) => `<li><p>${item}</p></li>`).join("")}</ul>`);
  }
  blocks.push(...rest.map(renderSection));
  return blocks.join("");
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(9, 30, 0, 0);
  return date;
}

async function upsertCategory(category: { name: string; slug: string }) {
  const existing = await db.query.categories.findFirst({
    where: eq(categories.slug, category.slug),
  });
  if (existing) return existing.id;
  const [inserted] = await db.insert(categories).values(category).$returningId();
  return inserted.id;
}

async function upsertTag(tag: { name: string; slug: string }) {
  const existing = await db.query.tags.findFirst({ where: eq(tags.slug, tag.slug) });
  if (existing) return existing.id;
  const [inserted] = await db.insert(tags).values(tag).$returningId();
  return inserted.id;
}

async function upsertAuthor(author: (typeof demoAuthors)[number], roleId: number) {
  const email = `${author.username}@${DEMO_EMAIL_DOMAIN}`;
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return existing.auth_id as string;
  const authId = IdGenerator.bigIntId();
  await db.insert(users).values({
    ...author,
    email,
    auth_id: authId,
    role_id: roleId,
    auth_type: "local",
    email_verified: true,
  });
  return authId;
}

/**
 * Demo administrator for trying the dashboard: admin@demo.penstack.dev.
 * Only created when DEMO_ADMIN_PASSWORD is set, so no default password ever
 * exists; re-running with a new value updates it. Removed with --remove.
 */
async function upsertDemoAdmin() {
  const password = process.env.DEMO_ADMIN_PASSWORD;
  if (!password) {
    console.log("ℹ️  Skipping demo admin (set DEMO_ADMIN_PASSWORD to create one)");
    return;
  }
  if (password.length < 12) throw new Error("DEMO_ADMIN_PASSWORD must be at least 12 characters");

  const adminRole = await db.query.roles.findFirst({ where: eq(roles.name, "admin") });
  if (!adminRole) throw new Error("Roles are missing. Run the base seed first: pnpm db:seeds");

  const email = `admin@${DEMO_EMAIL_DOMAIN}`;
  const hashed = await bcrypt.hash(password, 10);
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    await db.update(users).set({ password: hashed, role_id: adminRole.id }).where(eq(users.email, email));
  } else {
    await db.insert(users).values({
      name: "Demo Admin",
      username: "demo-admin",
      email,
      password: hashed,
      auth_id: IdGenerator.bigIntId(),
      role_id: adminRole.id,
      auth_type: "local",
      email_verified: true,
      title: "Administrator",
    });
  }
  console.log(`✅ Demo admin ready: ${email}`);
}

async function seed() {
  const authorRole = await db.query.roles.findFirst({ where: eq(roles.name, "author") });
  if (!authorRole) {
    throw new Error("Roles are missing. Run the base seed first: pnpm db:seeds");
  }
  await upsertDemoAdmin();

  const categoryIds = new Map<string, number>();
  for (const category of demoCategories) {
    categoryIds.set(category.slug, await upsertCategory(category));
  }
  const tagIds = new Map<string, number>();
  for (const tag of demoTags) tagIds.set(tag.slug, await upsertTag(tag));
  const authorIds = new Map<string, string>();
  for (const author of demoAuthors) {
    authorIds.set(author.username, await upsertAuthor(author, authorRole.id));
  }
  console.log("✅ Categories, tags and authors ready");

  let created = 0;
  const createdPostIds: number[] = [];
  for (const post of demoPosts) {
    const exists = await db.query.posts.findFirst({ where: eq(posts.slug, post.slug) });
    if (exists) continue;

    const [image] = await db
      .insert(medias)
      .values({
        name: `${post.image}.jpg`,
        url: `https://picsum.photos/seed/${post.image}/1600/1067`,
        type: "image",
        mime_type: "image/jpeg",
        size: 0,
        width: 1600,
        height: 1067,
        alt_text: post.imageAlt,
        folder: DEMO_FOLDER,
      })
      .$returningId();

    const content = renderContent(post);
    const date = daysAgo(post.daysAgo);
    const [inserted] = await db
      .insert(posts)
      .values({
        post_id: IdGenerator.uuid(),
        title: post.title,
        slug: post.slug,
        summary: post.summary,
        content,
        status: "published",
        visibility: "public",
        author_id: authorIds.get(post.author)!,
        category_id: categoryIds.get(post.category)!,
        featured_image_id: image.id,
        reading_time: Math.max(1, calculateReadingTime(stripHtml(content))),
        allow_comments: true,
        send_newsletter: false,
        created_at: date,
        // published_at is generated from updated_at for published posts.
        updated_at: date,
      })
      .$returningId();

    if (post.tags.length) {
      await db.insert(postTags).values(
        post.tags.map((slug) => ({ post_id: inserted.id, tag_id: tagIds.get(slug)! }))
      );
    }
    createdPostIds.push(inserted.id);
    created++;
  }
  console.log(`✅ ${created} posts created (${demoPosts.length - created} already existed)`);

  const [lead] = createdPostIds;
  if (lead) {
    await db.insert(comments).values([
      {
        post_id: lead,
        author_id: authorIds.get("phoenix")!,
        content: "The point about quantifying outcomes is the one most people skip. Great read.",
        status: "approved",
      },
      {
        post_id: lead,
        author_id: authorIds.get("lana")!,
        content: "Sharing this with our next cohort of interns.",
        status: "approved",
      },
    ]);
    console.log("✅ Comments added");
  }

  await seedShowcase(authorIds.get("phoenix")!, categoryIds.get("engineering")!);
}

const SHOWCASE_SLUG = "formatting-showcase";

/**
 * One article that uses every block the editor offers, for checking themes
 * and renderers: code, callouts, a table, embeds and post cards.
 */
async function seedShowcase(authorId: string, categoryId: number) {
  const exists = await db.query.posts.findFirst({ where: eq(posts.slug, SHOWCASE_SLUG) });
  if (exists) return;

  const linked = await db.query.posts.findMany({
    where: inArray(posts.slug, ["async-communication-that-works", "writing-code-reviews-people-look-forward-to"]),
    columns: { post_id: true },
  });
  const code = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const content = [
    "<p>This article exists to show every content block in one place. Use it to check a theme in light and dark mode.</p>",
    "<h2>Text and lists</h2>",
    '<p>Body text with <strong>bold</strong>, <em>italic</em>, <mark>highlighted</mark>, <code>inline code</code> and a <a href="https://llmstxt.org" target="_blank">link</a>.</p>',
    "<ol><li><p>An ordered list</p></li><li><p>With a second item</p></li></ol>",
    "<blockquote><p>A plain quote uses the article's quote style.</p></blockquote>",
    "<h2>Callouts</h2>",
    ...(["info", "success", "warning", "danger"] as const).map(
      (variant) =>
        `<blockquote variant="${variant}" data-variant="${variant}"><p>This is a <strong>${variant}</strong> callout.</p></blockquote>`
    ),
    "<h2>Code</h2>",
    `<pre language="typescript"><code class="language-typescript">${code(
      'type Post = { title: string; tags: string[] };\n\n// Only published posts are public.\nexport function isPublic(post: Post & { status: string }) {\n  return post.status === "published";\n}'
    )}</code></pre>`,
    `<pre language="bash"><code class="language-bash">${code("pnpm install\npnpm db:seed-demo")}</code></pre>`,
    "<h2>Table</h2>",
    "<table><thead><tr><th><p>Block</p></th><th><p>Markdown</p></th></tr></thead><tbody><tr><td><p>Callout</p></td><td><p>Labelled quote</p></td></tr><tr><td><p>Code</p></td><td><p>Fenced, with language</p></td></tr></tbody></table>",
    "<h2>Embeds</h2>",
    '<div data-type="penstack-youtube-embed" videoid="aqz-KE-bpKQ" title="Big Buck Bunny"></div>',
    '<div data-type="penstack-twitter-embed" tweetid="20" username="jack" caption="The first post on Twitter."></div>',
    "<h2>Related posts</h2>",
    linked.length
      ? `<div data-type="post-card" postids="${linked.map((post) => post.post_id).join(",")}" customtitle="Read next"></div>`
      : "",
  ].join("");

  const date = daysAgo(1);
  await db.insert(posts).values({
    post_id: IdGenerator.uuid(),
    title: "Formatting showcase",
    slug: SHOWCASE_SLUG,
    summary: "Every content block in one article: text, callouts, code, tables, embeds and post cards.",
    content,
    status: "published",
    visibility: "public",
    author_id: authorId,
    category_id: categoryId,
    reading_time: 2,
    allow_comments: false,
    send_newsletter: false,
    created_at: date,
    updated_at: date,
  });
  console.log("✅ Formatting showcase created");
}

async function remove() {
  const demoUsers = await db
    .select({ authId: users.auth_id })
    .from(users)
    .where(like(users.email, `%@${DEMO_EMAIL_DOMAIN}`));
  const authorIds = demoUsers.map((user) => user.authId as string);

  if (authorIds.length) {
    const demoPostRows = await db
      .select({ id: posts.id })
      .from(posts)
      .where(inArray(posts.author_id, authorIds));
    const postIds = demoPostRows.map((row) => row.id);
    if (postIds.length) {
      await db.delete(postTags).where(inArray(postTags.post_id, postIds));
      await db.delete(comments).where(inArray(comments.post_id, postIds));
      await db.delete(posts).where(inArray(posts.id, postIds));
    }
    await db.delete(comments).where(inArray(comments.author_id, authorIds));
    await db.delete(users).where(inArray(users.auth_id, authorIds));
    console.log(`🗑️  Removed ${postIds.length} posts and ${authorIds.length} authors`);
  }
  await db.delete(medias).where(and(eq(medias.folder, DEMO_FOLDER), eq(medias.size, 0)));
  await db.delete(newsletterSubscribers).where(like(newsletterSubscribers.email, `%@${DEMO_EMAIL_DOMAIN}`));
  // Categories and tags are left in place: real posts may already use them.
  console.log("✅ Demo content removed");
}

const run = process.argv.includes("--remove") ? remove : seed;
run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Demo seed failed:", error);
    process.exit(1);
  });
