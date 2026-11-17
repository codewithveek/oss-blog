"use client";
import { useId } from "react";
import { ImageIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Switch } from "@/src/components/ui/switch";
import { Textarea } from "@/src/components/ui/textarea";
import type { SettingsForm } from "@/src/hooks/use-settings-form";

/** One settings row: label and help on the left, the control on the right. */
export function SettingRow({
  label,
  description,
  htmlFor,
  children,
}: {
  label: string;
  description?: React.ReactNode;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-3 border-b py-6 first:pt-0 last:border-b-0 last:pb-0 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:gap-8">
      <div>
        <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
          {label}
        </label>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="min-w-0 max-w-xl">{children}</div>
    </div>
  );
}

type FieldProps = {
  form: SettingsForm;
  name: string;
  label: string;
  description?: React.ReactNode;
  placeholder?: string;
};

export function TextSetting({ form, name, label, description, placeholder, type = "text" }: FieldProps & { type?: string }) {
  const id = useId();
  return (
    <SettingRow label={label} description={description} htmlFor={id}>
      <Input
        id={id}
        type={type}
        value={form.value(name)}
        placeholder={placeholder}
        onChange={(event) => form.setValue(name, event.target.value)}
      />
    </SettingRow>
  );
}

export function TextareaSetting({ form, name, label, description, placeholder }: FieldProps) {
  const id = useId();
  return (
    <SettingRow label={label} description={description} htmlFor={id}>
      <Textarea
        id={id}
        rows={3}
        value={form.value(name)}
        placeholder={placeholder}
        onChange={(event) => form.setValue(name, event.target.value)}
        className="bg-background px-3.5 py-2.5 shadow-xs md:text-base"
      />
    </SettingRow>
  );
}

/** A secret (API key, token): never displayed; typing replaces the saved value. */
export function SecretSetting({ form, name, label, description, placeholder }: FieldProps) {
  const id = useId();
  const saved = form.hasSavedSecret(name);
  return (
    <SettingRow label={label} description={description} htmlFor={id}>
      <div className="flex gap-2">
        <Input
          id={id}
          type="password"
          autoComplete="off"
          value={saved ? "" : form.value(name)}
          placeholder={saved ? "Saved. Type a new value to replace it" : placeholder}
          onChange={(event) => form.setValue(name, event.target.value)}
        />
        {saved && (
          <Button variant="outline" onClick={() => form.setValue(name, "")}>
            Remove
          </Button>
        )}
      </div>
    </SettingRow>
  );
}

export function ToggleSetting({ form, name, label, description }: Omit<FieldProps, "placeholder">) {
  const id = useId();
  return (
    <SettingRow label={label} description={description} htmlFor={id}>
      <Switch
        id={id}
        checked={form.enabled(name)}
        onCheckedChange={(checked) => form.setEnabled(name, checked)}
      />
    </SettingRow>
  );
}

/** A value that only applies when switched on (e.g. an analytics ID). */
export function ToggledTextSetting({ form, name, label, description, placeholder }: FieldProps) {
  const id = useId();
  const on = form.enabled(name);
  return (
    <SettingRow label={label} description={description} htmlFor={id}>
      <div className="flex items-center gap-3">
        <Switch
          aria-label={`Enable ${label}`}
          checked={on}
          onCheckedChange={(checked) => form.setEnabled(name, checked)}
        />
        <Input
          id={id}
          value={form.value(name)}
          placeholder={placeholder}
          disabled={!on}
          onChange={(event) => form.setValue(name, event.target.value)}
        />
      </div>
    </SettingRow>
  );
}

/** Image URL with a preview and a button to pick from the media library. */
export function ImageSetting({
  form,
  name,
  label,
  description,
  onPick,
}: Omit<FieldProps, "placeholder"> & { onPick: () => void }) {
  const id = useId();
  const url = form.value(name);
  return (
    <SettingRow label={label} description={description} htmlFor={id}>
      <div className="flex items-start gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-surface">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- user-supplied URL
            <img src={url} alt="" className="size-full object-contain" />
          ) : (
            <ImageIcon className="size-6 text-subtle-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Input
            id={id}
            value={url}
            placeholder="https://…"
            onChange={(event) => form.setValue(name, event.target.value)}
          />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onPick}>
              Choose from library
            </Button>
            {url && (
              <Button variant="ghost" size="sm" onClick={() => form.setValue(name, "")}>
                Remove
              </Button>
            )}
          </div>
        </div>
      </div>
    </SettingRow>
  );
}
