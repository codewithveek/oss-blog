"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDownIcon, MenuIcon, SearchIcon } from "lucide-react";
import { Button, buttonVariants } from "@/src/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/src/components/ui/sheet";
import { useAuth } from "@/src/hooks/useAuth";
import { useCategories } from "@/src/hooks/useCategories";
import { useScrolled } from "@/src/hooks/use-scrolled";
import { cn } from "@/src/lib/utils";
import { Container } from "./container";
import { SiteLogo } from "./site-logo";
import { ThemeToggle } from "./theme-toggle";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Articles", href: "/articles" },
  { label: "Tutorials", href: "/resources/tutorials" },
  { label: "Newsletter", href: "/newsletter" },
];

const navLinkClass =
  "rounded-md px-3 py-2 text-base font-semibold text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:text-foreground";

export function SiteHeader() {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolled();
  const { data } = useCategories({ limit: 8, hasPostsOnly: true });
  const categories = data?.results ?? [];

  const authLinks = isLoading ? null : user ? (
    <Link href="/dashboard" className={buttonVariants()}>
      Dashboard
    </Link>
  ) : (
    <>
      <Link href="/auth/signin" className={buttonVariants({ variant: "ghost" })}>
        Log in
      </Link>
      <Link href="/auth/signup" className={buttonVariants()}>
        Sign up
      </Link>
    </>
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors",
        scrolled
          ? "border-border bg-background/90 backdrop-blur-md"
          : "border-transparent bg-background"
      )}
    >
      <Container className="flex h-(--header-height) items-center gap-8">
        <SiteLogo />

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={navLinkClass}
            >
              {link.label}
            </Link>
          ))}
          {categories.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(navLinkClass, "group flex items-center gap-1.5")}
              >
                Topics
                <ChevronDownIcon className="size-4 transition-transform group-aria-expanded:rotate-180" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="min-w-48">
                {categories.map((category) => (
                  <DropdownMenuItem
                    key={category.slug}
                    render={<Link href={`/category/${category.slug}`} />}
                  >
                    {category.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link
            href="/search"
            aria-label="Search articles"
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <SearchIcon className="size-5" />
          </Link>
          <ThemeToggle />
          <div className="hidden items-center gap-2 lg:flex">{authLinks}</div>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open menu"
                  className="lg:hidden"
                />
              }
            >
              <MenuIcon className="size-6" />
            </SheetTrigger>
            <SheetContent side="right" className="w-full gap-0 sm:max-w-sm">
              <SheetHeader className="border-b">
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav
                aria-label="Mobile"
                className="flex flex-1 flex-col overflow-y-auto p-4"
              >
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={cn(navLinkClass, "py-3")}
                  >
                    {link.label}
                  </Link>
                ))}
                {categories.length > 0 && (
                  <>
                    <p className="mt-4 px-3 py-2 text-sm font-semibold text-subtle-foreground">
                      Topics
                    </p>
                    {categories.map((category) => (
                      <Link
                        key={category.slug}
                        href={`/category/${category.slug}`}
                        onClick={() => setMenuOpen(false)}
                        className={cn(navLinkClass, "py-3")}
                      >
                        {category.name}
                      </Link>
                    ))}
                  </>
                )}
              </nav>
              <div
                className="flex flex-col gap-3 border-t p-4 *:w-full"
                onClick={() => setMenuOpen(false)}
              >
                {authLinks}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
}
