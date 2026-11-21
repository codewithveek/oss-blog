import { SiteSettings } from "@/src/types";

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: { value: "Penstack", enabled: true, encrypted: false },
  siteDescription: { value: "", enabled: true, encrypted: false },
  siteOpengraph: { value: "", enabled: true, encrypted: false },
  siteLogo: { value: "", enabled: true, encrypted: false },
  siteLogoMobile: { value: "", enabled: true, encrypted: false },
  siteFavicon: { value: "", enabled: true, encrypted: false },
  maintenanceMode: { value: "false", enabled: false, encrypted: false },
  gaId: { value: "", enabled: false, encrypted: false },
  gtmId: { value: "", enabled: false, encrypted: false },
  mixpanelToken: { value: "", enabled: false, encrypted: false },
  posthogKey: { value: "", enabled: false, encrypted: false },
  posthogHost: {
    value: "https://app.posthog.com",
    enabled: false,
    encrypted: false,
  },
  sentryDsn: { value: "", enabled: false, encrypted: false },
  sentryEnvironment: { value: "production", enabled: false, encrypted: false },
  errorTracking: { value: "false", enabled: false, encrypted: false },
  performanceMonitoring: { value: "false", enabled: false, encrypted: false },
  cloudinaryName: { value: "", enabled: false, encrypted: false },
  maxUploadSize: { value: "10", enabled: true, encrypted: false },
  defaultMediaFolder: { value: "uploads", enabled: true, encrypted: false },
  apiRateLimit: { value: "100", enabled: true, encrypted: false },
  cacheDuration: { value: "30", enabled: true, encrypted: false },
  emailFrom: { value: "", enabled: true, encrypted: false },
  newsletterEmailFrom: { value: "", enabled: false, encrypted: false },
  emailFromName: { value: "", enabled: true, encrypted: false },
  localPostAnalytics: { value: "", enabled: false, encrypted: false },
  showSiteNameWithLogo: { value: "", enabled: false, encrypted: false },
  // Profile URLs shown in the footer; empty ones are hidden.
  socialX: { value: "", enabled: true, encrypted: false },
  socialGithub: { value: "", enabled: true, encrypted: false },
  socialLinkedin: { value: "", enabled: true, encrypted: false },
  socialFacebook: { value: "", enabled: true, encrypted: false },
  socialInstagram: { value: "", enabled: true, encrypted: false },
  socialYoutube: { value: "", enabled: true, encrypted: false },
  // Videos on the tutorials page, as a JSON array of { title, videoId }.
  tutorialVideos: { value: "[]", enabled: true, encrypted: false },
  resendApiKey: { value: "", enabled: true, encrypted: false },
  // When on, new comments wait for a moderator before appearing.
  commentModeration: { value: "", enabled: false, encrypted: false },
};

/**
 * Settings safe to send to every visitor (embedded in each page). Anything
 * not listed here, secrets included, stays on the server.
 */
export const PUBLIC_SETTING_KEYS = [
  "siteName", "siteDescription", "siteOpengraph", "siteFavicon", "siteLogo",
  "siteLogoMobile", "showSiteNameWithLogo", "maintenanceMode", "localPostAnalytics",
  "emailFrom", "gaId", "gtmId", "cloudinaryName", "maxUploadSize", "defaultMediaFolder",
  "socialX", "socialGithub", "socialLinkedin", "socialFacebook", "socialInstagram",
  "socialYoutube", "tutorialVideos",
] as const satisfies readonly (keyof typeof DEFAULT_SETTINGS)[];
