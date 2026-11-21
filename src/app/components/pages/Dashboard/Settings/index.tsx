"use client";
import { useState } from "react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { MediaModal } from "@/src/app/components/Dashboard/Medias/MediaModal";
import Loader from "@/src/app/components/Loader";
import { DashboardPageHeader, DashboardPanel } from "@/src/components/dashboard/page-header";
import {
  ImageSetting,
  SecretSetting,
  SettingRow,
  TextareaSetting,
  TextSetting,
  ToggledTextSetting,
  ToggleSetting,
} from "@/src/components/dashboard/settings/fields";
import { TutorialsEditor } from "@/src/components/dashboard/settings/tutorials-editor";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useSettingsForm, type SettingsForm } from "@/src/hooks/use-settings-form";

const SECTIONS = ["general", "social", "tutorials", "email", "analytics"] as const;
type Section = (typeof SECTIONS)[number];
const LABELS: Record<Section, string> = {
  general: "General",
  social: "Social links",
  tutorials: "Tutorials",
  email: "Email",
  analytics: "Analytics",
};

type ImageField = "siteLogo" | "siteFavicon" | "siteOpengraph";

export default function DashboardSettingsPage() {
  const form = useSettingsForm();
  const [section, setSection] = useQueryState(
    "tab",
    parseAsStringLiteral(SECTIONS).withDefault("general")
  );
  const [pickingFor, setPickingFor] = useState<ImageField | null>(null);

  if (form.isLoading) return <Loader loadingText="Loading settings" />;
  if (form.isError || !form.settings) {
    return <p className="text-destructive">Settings couldn&apos;t be loaded. Refresh to try again.</p>;
  }

  return (
    <div className="space-y-6 pb-24">
      <DashboardPageHeader title="Settings" description="Manage how your blog looks and works." />

      <Tabs value={section} onValueChange={(value) => setSection(value as Section)}>
        <TabsList variant="line" className="w-full justify-start gap-2 overflow-x-auto border-b">
          {SECTIONS.map((key) => (
            <TabsTrigger key={key} value={key} className="flex-none px-3">
              {LABELS[key]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <DashboardPanel>
        {section === "general" && <GeneralSection form={form} onPick={setPickingFor} />}
        {section === "social" && <SocialSection form={form} />}
        {section === "tutorials" && <TutorialsSection form={form} />}
        {section === "email" && <EmailSection form={form} />}
        {section === "analytics" && <AnalyticsSection form={form} />}
      </DashboardPanel>

      {form.changedCount > 0 && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-xl items-center justify-between gap-4 rounded-xl border bg-background px-4 py-3 shadow-overlay lg:left-72"
        >
          <p className="text-sm text-muted-foreground">
            {form.changedCount === 1 ? "1 unsaved change" : `${form.changedCount} unsaved changes`}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={form.discard} disabled={form.isSaving}>
              Discard
            </Button>
            <Button onClick={form.save} disabled={form.isSaving}>
              {form.isSaving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      )}

      <MediaModal
        isOpen={pickingFor !== null}
        onClose={() => setPickingFor(null)}
        multiple={false}
        maxSelection={1}
        onSelect={(media) => {
          if (pickingFor && !Array.isArray(media)) form.setValue(pickingFor, media.url);
          setPickingFor(null);
        }}
      />
    </div>
  );
}

function GeneralSection({ form, onPick }: { form: SettingsForm; onPick: (field: ImageField) => void }) {
  return (
    <>
      <TextSetting form={form} name="siteName" label="Site name" placeholder="My blog" />
      <TextareaSetting
        form={form}
        name="siteDescription"
        label="Description"
        description="Shown on the home page, in search results and when links are shared."
      />
      <ImageSetting
        form={form}
        name="siteLogo"
        label="Logo"
        description="Wide logos work best, around 650 × 250. Without one, the site name is shown."
        onPick={() => onPick("siteLogo")}
      />
      <ToggleSetting
        form={form}
        name="showSiteNameWithLogo"
        label="Show name beside the logo"
        description="Useful when the logo is only an icon."
      />
      <ImageSetting
        form={form}
        name="siteFavicon"
        label="Favicon"
        description="Square image shown in browser tabs."
        onPick={() => onPick("siteFavicon")}
      />
      <ImageSetting
        form={form}
        name="siteOpengraph"
        label="Sharing image"
        description="Default preview image for shared links, 1200 × 630. Without one, an image is generated."
        onPick={() => onPick("siteOpengraph")}
      />
      <ToggleSetting
        form={form}
        name="commentModeration"
        label="Hold comments for review"
        description="New comments stay hidden until a moderator approves them in Comments."
      />
    </>
  );
}

const socialFields = [
  { name: "socialX", label: "X", placeholder: "https://x.com/yourname" },
  { name: "socialLinkedin", label: "LinkedIn", placeholder: "https://www.linkedin.com/in/yourname" },
  { name: "socialFacebook", label: "Facebook", placeholder: "https://facebook.com/yourpage" },
  { name: "socialInstagram", label: "Instagram", placeholder: "https://instagram.com/yourname" },
  { name: "socialYoutube", label: "YouTube", placeholder: "https://youtube.com/@yourchannel" },
  { name: "socialGithub", label: "GitHub", placeholder: "https://github.com/yourname" },
];

function SocialSection({ form }: { form: SettingsForm }) {
  return (
    <>
      <p className="mb-6 text-sm text-muted-foreground">
        Profiles linked in the site footer. Leave a field empty to hide it.
      </p>
      {socialFields.map((field) => (
        <TextSetting key={field.name} form={form} type="url" {...field} />
      ))}
    </>
  );
}

function TutorialsSection({ form }: { form: SettingsForm }) {
  return (
    <>
      <ToggleSetting
        form={form}
        name="tutorialVideos"
        label="Tutorials page"
        description="Turn off to hide the page and its links."
      />
      <SettingRow label="Videos" description="Shown in this order on the tutorials page.">
        <TutorialsEditor form={form} />
      </SettingRow>
    </>
  );
}

function EmailSection({ form }: { form: SettingsForm }) {
  return (
    <>
      <SecretSetting
        form={form}
        name="resendApiKey"
        label="Resend API key"
        description="Used to send verification emails and newsletters."
        placeholder="re_…"
      />
      <TextSetting
        form={form}
        name="emailFrom"
        type="email"
        label="Send from"
        description="Address emails come from. Its domain must be verified in Resend."
        placeholder="hello@example.com"
      />
      <TextSetting form={form} name="emailFromName" label="Sender name" placeholder="My blog" />
      <TextSetting
        form={form}
        name="newsletterEmailFrom"
        type="email"
        label="Newsletter address"
        description="Optional. Newsletters use this address instead of the one above."
        placeholder="newsletter@example.com"
      />
    </>
  );
}

function AnalyticsSection({ form }: { form: SettingsForm }) {
  return (
    <>
      <ToggleSetting
        form={form}
        name="localPostAnalytics"
        label="Built-in view counts"
        description="Count article views in your own database for the dashboard overview."
      />
      <ToggledTextSetting
        form={form}
        name="gaId"
        label="Google Analytics"
        description="GA4 measurement ID."
        placeholder="G-XXXXXXXXXX"
      />
      <ToggledTextSetting
        form={form}
        name="gtmId"
        label="Google Tag Manager"
        description="Container ID."
        placeholder="GTM-XXXXXXX"
      />
      <SecretSetting form={form} name="mixpanelToken" label="Mixpanel token" placeholder="Project token" />
      <ToggleSetting form={form} name="mixpanelToken" label="Use Mixpanel" />
    </>
  );
}
