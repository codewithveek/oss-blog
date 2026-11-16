import type { IconType } from "react-icons";
import {
  FaFacebook,
  FaGithub,
  FaInstagram,
  FaLinkedin,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import type { SiteSettings } from "@/src/types";

const networks: { key: keyof SiteSettings; label: string; icon: IconType }[] = [
  { key: "socialX", label: "X", icon: FaXTwitter },
  { key: "socialLinkedin", label: "LinkedIn", icon: FaLinkedin },
  { key: "socialFacebook", label: "Facebook", icon: FaFacebook },
  { key: "socialInstagram", label: "Instagram", icon: FaInstagram },
  { key: "socialYoutube", label: "YouTube", icon: FaYoutube },
  { key: "socialGithub", label: "GitHub", icon: FaGithub },
];

/** Social profiles configured in site settings, in display order. */
export function getSocialLinks(settings: SiteSettings | undefined) {
  return networks.flatMap(({ key, label, icon }) => {
    const entry = settings?.[key];
    const href = entry?.enabled ? entry.value?.trim() : "";
    return href && /^https?:\/\//.test(href) ? [{ label, href, icon }] : [];
  });
}
