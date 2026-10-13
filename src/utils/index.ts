import { formatDistanceToNowStrict, format } from "date-fns";
import { SnowflakeIdGenerator } from "@green-auth/snowflake-unique-id";
import { FeaturedPostType, PostSelect } from "../types";
import { type NextRequest } from "next/server";
import { v4 as uuidv4 } from "uuid";
import isEmpty from "just-is-empty";
import slugify from "slugify";
import { decode, encode } from "html-entities";
import {
  defaultPermalinkType,
  permalinkFormats,
  PermalinkType,
} from "./permalink";
import { cleanUrl, getSiteUrl, resolveUrl } from "./url";

type PercentageDifferenceResult = {
  formatted: string;
  raw: number;
};

export function calculatePercentageDifference(
  oldValue: number,
  newValue: number,
  decimalPlaces = 1
): PercentageDifferenceResult {
  if (!Number.isFinite(oldValue) || !Number.isFinite(newValue)) {
    throw new Error("Inputs must be valid numerical values");
  }

  // Analytics treats growth from zero as the new count multiplied by 100.
  const growth =
    oldValue === 0
      ? newValue * 100
      : ((newValue - oldValue) / oldValue) * 100;
  const raw = oldValue === 0 ? growth : Number(growth.toFixed(decimalPlaces));
  return { raw, formatted: `${growth > 0 ? "+" : ""}${raw}%` };
}

const READING_WORDS_PER_MINUTE = 238;

export function calculateReadingTime(content: string) {
  const wordCount = content.match(/\S+/g)?.length || 0;
  return Math.ceil(wordCount / READING_WORDS_PER_MINUTE);
}

export function stripHtml(html: string) {
  return html.replace(/<[^>]*>/g, "\n").replaceAll("\n", " ");
}
export function decodeAndSanitizeHtml(html: string) {
  return decode(html);
}
export function sanitizeAndEncodeHtml(html: string) {
  return encode(html);
}

export const snowflakeIdGenerator = new SnowflakeIdGenerator({
  nodeId: 10,
  sequenceBits: 20,
});
export const IdGenerator = {
  bigIntId: () => snowflakeIdGenerator.bigIntId(),
  uuid: () => uuidv4(),
};

export function formatDate(date: Date): string {
  if (!date) return "Invalid date";
  try {
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    if (diff < 60000) {
      return formatDistanceToNowStrict(date, {
        addSuffix: true,
        unit: "second",
      });
    } else if (diff < 3600000) {
      return formatDistanceToNowStrict(date, {
        addSuffix: true,
        unit: "minute",
      });
    } else if (diff < 86400000) {
      return formatDistanceToNowStrict(date, { addSuffix: true, unit: "hour" });
    } else {
      return format(date, "MMM d, yyyy");
    }
  } catch (error) {
    return "Invalid date";
  }
}

export function shortenText(text: string, len = 50) {
  return text?.length > len ? text?.substring(0, len) + "..." : text;
}

export function generatePostUrl(
  post: PostSelect | FeaturedPostType,
  format: PermalinkType = defaultPermalinkType,
  prefix = ""
): string {
  const date = new Date((post?.published_at as Date) || post?.updated_at);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  let permalink = permalinkFormats[format]
    .replace("%prefix%", prefix)
    .replace("%year%", String(year))
    .replace("%month%", month)
    .replace("%day%", day)
    .replace("%category%", post?.category?.slug || "")
    .replace("%postname%", post?.slug || "");

  return resolveUrl(getSiteUrl(), cleanUrl(permalink));
}

type QueryParamValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Array<string | number | boolean>;
type QueryParamObject = {
  [key: string]: QueryParamValue | QueryParamObject;
};

export function objectToQueryParams<T extends object = QueryParamObject>(
  params: T,
  prefix = ""
): string {
  const pairs: string[] = [];
  const addPair = (key: string, value: unknown, suffix = "") => {
    pairs.push(
      `${encodeURIComponent(key)}${suffix}=${encodeURIComponent(String(value))}`
    );
  };

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const queryKey = prefix ? `${prefix}[${key}]` : key;

    if (Array.isArray(value)) {
      value.forEach((item) => addPair(queryKey, item, "[]"));
    } else if (typeof value === "object") {
      const nested = objectToQueryParams(value, queryKey);
      if (nested) pairs.push(nested);
    } else {
      addPair(queryKey, value);
    }
  }

  return pairs.join("&");
}

export function getServerSearchParams<T extends object>(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const params = Object.fromEntries(searchParams);
  return params as T;
}
interface LinkAttrs {
  href: string;
  target: string;
  rel: string;
  class: string | null;
}

interface Mark {
  type: string;
  attrs: LinkAttrs;
}

interface ContentItem {
  type: string;
  marks?: Mark[];
  text?: string;
}

interface ParagraphAttrs {
  textAlign: string;
}

interface ParagraphItem {
  type: string;
  attrs: ParagraphAttrs;
  content: ContentItem[];
}

interface ExtractResult {
  firstContent: ContentItem[] | null;
  text: string | null;
  linkMark: Mark | null;
}

export const extractContentAndLinkMark = (
  data: ParagraphItem[]
): ExtractResult => {
  const firstContent = Array.isArray(data) ? data[0]?.content || null : null;
  const firstInline = firstContent?.[0];
  return {
    firstContent,
    text: firstInline?.text || null,
    linkMark: firstInline?.marks?.find((mark) => mark.type === "link") || null,
  };
};

const BYTE_UNITS = ["Bytes", "KB", "MB", "GB", "TB", "PB"];

export const formatBytes = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 Bytes";
  const unit = Math.min(
    Math.max(0, Math.floor(Math.log(bytes) / Math.log(1024))),
    BYTE_UNITS.length - 1
  );
  const amount = Number((bytes / 1024 ** unit).toFixed(2));
  return `${amount} ${BYTE_UNITS[unit]}`;
};

export const nativeFormatDate = (date: string | Date) => {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export const isSecretKey = (key: string) => {
  const _key = key.toLowerCase();
  return (
    _key.includes("key") || _key.includes("secret") || _key.includes("token")
  );
};
export const generateSlug = (
  text: string,
  options: {
    replacement?: string;
    remove?: RegExp;
    lower?: boolean;
    strict?: boolean;
    locale?: string;
    trim?: boolean;
  } = {}
) => {
  if (isEmpty(text)) return "";
  return slugify(text, {
    lower: true,
    strict: true,
    remove: /[*+~.()'"!:@]/g,
    ...options,
  });
};
