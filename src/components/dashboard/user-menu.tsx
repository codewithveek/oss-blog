"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { ChevronsUpDownIcon, LogOutIcon, UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { useAuth } from "@/src/hooks/useAuth";
import { withBasePath } from "@/src/lib/base-path";
import { getInitials } from "@/src/lib/content/post";
import { cn } from "@/src/lib/utils";

/** Signed-in user with a menu for their profile and signing out. */
export function UserMenu({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  if (!user) return null;
  const avatar = user.avatar || user.image || undefined;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className={cn(
          "flex w-full items-center gap-3 rounded-lg p-2 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
          compact && "w-auto justify-center"
        )}
      >
        <Avatar className="size-9">
          {avatar && <AvatarImage src={avatar} alt="" />}
          <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
        </Avatar>
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
            <ChevronsUpDownIcon className="size-4 shrink-0 text-subtle-foreground" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.username && (
          <DropdownMenuItem render={<Link href={`/author/${user.username}`} />}>
            <UserIcon />
            Public profile
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          onClick={() => signOut({ callbackUrl: withBasePath("/") })}
        >
          <LogOutIcon />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
