import "server-only";
import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import { isAllowedPort, isPublicAddress } from "./network";
import { MAX_UPLOAD_BYTES, mediaTypeForMime } from "./upload-rules";

export class RemoteFileError extends Error {}

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 20_000;

/**
 * DNS lookup that refuses private addresses. Checking at connect time (not
 * before the request) means a hostname can't resolve to a public address
 * for a check and a private one for the connection.
 */
const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    const list = addresses as { address: string; family: number }[];
    if (!list.length || list.some((entry) => !isPublicAddress(entry.address))) {
      return callback(new RemoteFileError("That address isn't reachable from here."), "", 4);
    }
    if (options.all) return (callback as unknown as (e: null, a: typeof list) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

function checkUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new RemoteFileError("Enter a full http(s) address.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new RemoteFileError("Enter a full http(s) address.");
  if (url.username || url.password) throw new RemoteFileError("Addresses with a user name or password aren't supported.");
  if (!isAllowedPort(url)) throw new RemoteFileError("Only addresses on the standard web ports can be copied.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  // The lookup isn't used for literal IPs, so check those here.
  if (isIP(host) && !isPublicAddress(host)) throw new RemoteFileError("That address isn't reachable from here.");
  return url;
}

type Downloaded = { body: Buffer; contentType: string; filename: string };

function request(url: URL): Promise<{ status: number; location?: string; contentType: string; body: Buffer }> {
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = client.get(
      url,
      { lookup: publicOnlyLookup, timeout: TIMEOUT_MS, headers: { "user-agent": "PenstackMediaImport/1.0", accept: "*/*" } },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          return resolve({ status, location: res.headers.location, contentType: "", body: Buffer.alloc(0) });
        }
        if (status !== 200) {
          res.resume();
          return reject(new RemoteFileError(`The address answered with an error (${status}).`));
        }
        const contentType = String(res.headers["content-type"] ?? "");
        if (!mediaTypeForMime(contentType)) {
          res.destroy();
          return reject(new RemoteFileError("That address isn't an image, video, audio file, PDF or Word document."));
        }
        if (Number(res.headers["content-length"]) > MAX_UPLOAD_BYTES) {
          res.destroy();
          return reject(new RemoteFileError("That file is larger than 10 MB."));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_UPLOAD_BYTES) {
            res.destroy();
            reject(new RemoteFileError("That file is larger than 10 MB."));
          } else chunks.push(chunk);
        });
        res.on("end", () => resolve({ status, contentType, body: Buffer.concat(chunks) }));
        res.on("error", reject);
      }
    );
    req.on("timeout", () => req.destroy(new RemoteFileError("The address took too long to answer.")));
    req.on("error", (error) =>
      reject(error instanceof RemoteFileError ? error : new RemoteFileError("That address couldn't be reached."))
    );
  });
}

/**
 * Downloads a file from a public web address, following up to three
 * redirects. Each hop is checked again, and the size is capped while reading.
 */
export async function downloadRemoteFile(raw: string): Promise<Downloaded> {
  let url = checkUrl(raw);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await request(url);
    if (response.location) {
      url = checkUrl(new URL(response.location, url).toString());
      continue;
    }
    if (!response.body.length) throw new RemoteFileError("That file is empty.");
    const last = decodeURIComponent(url.pathname.split("/").pop() ?? "");
    return {
      body: response.body,
      contentType: response.contentType.split(";")[0].trim().toLowerCase(),
      filename: last.replace(/\.[^.]+$/, "") || "download",
    };
  }
  throw new RemoteFileError("That address redirects too many times.");
}
