"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { deleteShow, saveShow, type ShowInput } from "@/lib/podcasts/actions";
import { PODCAST_CATEGORIES } from "@/lib/podcasts/categories";
import type { PodcastShow } from "@/lib/podcasts/public";
import {
  CheckboxField,
  CoverField,
  Field,
  FormActions,
  httpsField,
  submittedStatus,
  TextField,
  type FormMessage,
} from "./podcast-fields";

export function PodcastShowForm({
  show,
  canUploadImages,
}: {
  show?: PodcastShow;
  canUploadImages: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<FormMessage | null>(null);
  const [form, setForm] = useState<ShowInput>({
    title: show?.title ?? "",
    description: show?.description ?? "",
    hosts: show?.hosts ?? "",
    language: show?.language === "en" ? "en" : "bn",
    category: show?.category ?? "News",
    coverImageUrl: show?.coverImageUrl ?? "",
    isExplicit: show?.isExplicit ?? false,
    ownerEmail: show?.ownerEmail ?? "",
    applePodcastsUrl: show?.applePodcastsUrl ?? "",
    spotifyUrl: show?.spotifyUrl ?? "",
    youtubeUrl: show?.youtubeUrl ?? "",
  });

  function set<Key extends keyof ShowInput>(key: Key, value: ShowInput[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const status = submittedStatus(event);
    setMessage(null);
    startTransition(async () => {
      const result = await saveShow(show?.id ?? null, form, status);
      if ("error" in result) setMessage({ text: result.error, isError: true });
      else if (show) setMessage({ text: "Saved." });
      else router.push(`/studio/podcasts/${result.id}`);
    });
  }

  function handleDelete() {
    if (!show || !window.confirm("Delete this show? This can't be undone.")) return;
    startTransition(async () => {
      const result = await deleteShow(show.id);
      if ("error" in result) setMessage({ text: result.error, isError: true });
      else router.push("/studio/podcasts");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-6">
      <TextField
        id="title"
        label="Show name"
        required
        maxLength={150}
        value={form.title}
        onChange={(event) => set("title", event.target.value)}
        className="text-lg"
      />
      <Field
        id="description"
        label="Description"
        hint="What the show is about and how often it comes out. Podcast apps show this too."
      >
        <Textarea
          id="description"
          aria-describedby="description-hint"
          required
          maxLength={4000}
          rows={4}
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
        />
      </Field>
      <CoverField
        id="cover"
        label="Cover art"
        hint="A square JPG or PNG between 1400 and 3000 pixels. Needed before you publish."
        value={form.coverImageUrl}
        onChange={(url) => set("coverImageUrl", url)}
        canUpload={canUploadImages}
      />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field id="category" label="Category">
          <Select
            id="category"
            value={form.category}
            onChange={(event) => set("category", event.target.value)}
          >
            {PODCAST_CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </Select>
        </Field>
        <Field id="language" label="Language">
          <Select
            id="language"
            value={form.language}
            onChange={(event) => set("language", event.target.value as ShowInput["language"])}
          >
            <option value="bn">Bangla</option>
            <option value="en">English</option>
          </Select>
        </Field>
        <TextField
          id="hosts"
          label="Hosts"
          maxLength={200}
          value={form.hosts}
          onChange={(event) => set("hosts", event.target.value)}
        />
        <TextField
          id="ownerEmail"
          label="Contact email"
          type="email"
          hint="Spotify sends a code here to check the show is yours. Anyone can see it in the feed."
          value={form.ownerEmail}
          onChange={(event) => set("ownerEmail", event.target.value.trim())}
        />
      </div>

      <fieldset className="grid grid-cols-1 gap-6 rounded-lg border border-line p-4 sm:grid-cols-3">
        <legend className="px-1 text-[13px] font-semibold text-[#46454A]">
          Where else people can listen (optional)
        </legend>
        <TextField
          id="applePodcastsUrl"
          label="Apple Podcasts"
          value={form.applePodcastsUrl}
          onChange={(event) => set("applePodcastsUrl", event.target.value.trim())}
          {...httpsField}
        />
        <TextField
          id="spotifyUrl"
          label="Spotify"
          value={form.spotifyUrl}
          onChange={(event) => set("spotifyUrl", event.target.value.trim())}
          {...httpsField}
        />
        <TextField
          id="youtubeUrl"
          label="YouTube channel"
          value={form.youtubeUrl}
          onChange={(event) => set("youtubeUrl", event.target.value.trim())}
          {...httpsField}
        />
      </fieldset>

      <CheckboxField
        id="isExplicit"
        label="Contains strong language or adult content"
        checked={form.isExplicit}
        onChange={(checked) => set("isExplicit", checked)}
      />

      <FormActions
        status={show?.status ?? "draft"}
        pending={pending}
        message={message}
        onDelete={show && handleDelete}
      />
    </form>
  );
}
