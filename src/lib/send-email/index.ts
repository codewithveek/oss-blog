import "server-only";

import { Resend } from "resend";
import { getSettings } from "../queries/settings";
import isEmpty from "just-is-empty";
import { ReactNode } from "react";
import { decryptKey } from "../encryption";

export const sendEmail = async ({
  to,
  from,
  subject,
  html,
  react,
  headers,
}: {
  from?: string;
  to: string;
  subject: string;
  html?: string;
  react: ReactNode;
  /** Extra headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
}) => {
  const siteSettings = await getSettings();
  if (!siteSettings?.resendApiKey?.value) {
    throw new Error("Email isn't set up: add a Resend API key in Settings → Email");
  }
  const resendApiKey = decryptKey(siteSettings.resendApiKey.value);
  const resend = new Resend(resendApiKey);
  let defaultFrom = "";

  if (isEmpty(from)) {
    defaultFrom = `${siteSettings?.emailFromName.value || siteSettings?.siteName?.value} <${siteSettings?.emailFrom.value}>`;
  }
  const result = await resend.emails.send({
    from: from || defaultFrom,
    to,
    subject,
    html,
    react,
    headers,
  });
  // Resend reports failures in the result rather than throwing.
  if (result.error) throw new Error(result.error.message);
  return result;
};
