"use client";
import Link from "next/link";
import { useSiteConfig } from "@/src/context/SiteConfig";
import { useCategories } from "@/src/hooks/useCategories";
import { useSiteNavigation } from "@/src/hooks/use-site-navigation";
import { getSocialLinks } from "@/src/lib/content/social";
import { Container } from "./container";
import { NewsletterForm } from "./newsletter-form";
import { SiteLogo } from "./site-logo";

const companyLinks = [
  { label: "Contact", href: "/contact" },
  { label: "Privacy", href: "/privacy-policy" },
];

const linkClass =
  "rounded-sm text-sm font-semibold text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

export function SiteFooter() {
  // Same sections as the header (minus Home), plus search.
  const exploreLinks = [
    ...useSiteNavigation().filter((link) => link.href !== "/"),
    { label: "Search", href: "/search" },
  ];
  const settings = useSiteConfig();
  const siteName = settings?.siteName?.value || "Penstack";
  const email = settings?.emailFrom?.value;
  const socialLinks = getSocialLinks(settings);
  const { data } = useCategories({ limit: 8, hasPostsOnly: true });
  const categories = data?.results ?? [];

  return (
    <footer className="border-t bg-background">
      <Container className="py-12 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-[1fr_auto] lg:gap-24">
          <div className="max-w-xs">
            <SiteLogo />
            {settings?.siteDescription?.value && (
              <p className="mt-4 text-sm text-muted-foreground">
                {settings.siteDescription.value}
              </p>
            )}
            {email && (
              <a href={`mailto:${email}`} className={`${linkClass} mt-4 block`}>
                {email}
              </a>
            )}
            {socialLinks.length > 0 && (
              <ul className="mt-6 flex gap-5">
                {socialLinks.map(({ label, href, icon: Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="block rounded-sm text-subtle-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <Icon className="size-5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-10 sm:grid-cols-3 lg:gap-x-20">
            <FooterColumn title="Explore" links={exploreLinks} />
            {categories.length > 0 && (
              <FooterColumn
                title="Topics"
                links={categories.map((category) => ({
                  label: category.name,
                  href: `/category/${category.slug}`,
                }))}
              />
            )}
            <FooterColumn title="Company" links={companyLinks} />
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-6 border-t pt-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Subscribe to our newsletter
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Stay up to date with the latest articles and announcements.
            </p>
          </div>
          <NewsletterForm className="md:w-auto" />
        </div>

        <p className="mt-8 border-t pt-8 text-sm text-subtle-foreground">
          © {new Date().getFullYear()} {siteName}. All rights reserved.
        </p>
      </Container>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm text-subtle-foreground">{title}</h2>
      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
