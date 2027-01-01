"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { deleteEpisode, saveEpisode, type EpisodeInput } from "@/lib/podcasts/actions";
import type { PodcastEpisode } from "@/lib/podcasts/public";
import { fromDateTimeField, toDateTimeField } from "@/lib/podcasts/release-date";
import { youTubeWatchUrl } from "@/lib/podcasts/youtube";
import type { PostStatus } from "@/lib/publishing/rules";
import { CheckboxField, CoverField, Field, httpsField, TextField } from "./podcast-fields";
import { PostActions, usePostForm } from "./post-actions";
import { TiptapEditor } from "./tiptap-editor";

/** The browser can read a file's length without downloading all of it. */
function readDuration(audioUrl: string): Promise<number | null> {
  return new Promise((resolve) => {
    const audio = new Audio();
    const finish = (seconds: number | null) => {
      clearTimeout(timer);
      audio.removeAttribute("src");
      resolve(seconds);
    };
    const timer = setTimeout(() => finish(null), 10_000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const seconds = Math.round(audio.duration);
      finish(Number.isFinite(seconds) && seconds > 0 ? seconds : null);
    };
    audio.onerror = () => finish(null);
    audio.src = audioUrl;
  });
}

const toNumber = (value: string) => (value === "" ? null : Number(value));

export function PodcastEpisodeForm({
  showId,
  episode,
  canPublish,
  canDelete = false,
  canUploadImages,
}: {
  showId: string;
  /** Left out for a new episode. */
  episode?: PodcastEpisode;
  canPublish: boolean;
  canDelete?: boolean;
  canUploadImages: boolean;
}) {
  const router = useRouter();
  const formId = useId();
  const { handleSubmit, actions } = usePostForm(episode?.status ?? "draft", save);
  // The server refuses to save over a change that this form doesn't know of.
  const [openedAt, setOpenedAt] = useState(episode?.updatedAt);
  const [releaseDate, setReleaseDate] = useState(toDateTimeField(episode?.publishedAt));
  const [form, setForm] = useState<Omit<EpisodeInput, "durationSeconds" | "publishedAt">>({
    title: episode?.title ?? "",
    summary: episode?.summary ?? "",
    notesJson: episode?.notesJson ?? {},
    audioUrl: episode?.audioUrl ?? "",
    youtubeUrl: episode?.youtubeId ? youTubeWatchUrl(episode.youtubeId) : "",
    imageUrl: episode?.imageUrl ?? "",
    seasonNumber: episode?.seasonNumber ?? null,
    episodeNumber: episode?.episodeNumber ?? null,
    episodeType: episode?.episodeType ?? "full",
    isExplicit: episode?.isExplicit ?? false,
  });

  function set<Key extends keyof typeof form>(key: Key, value: (typeof form)[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(status: PostStatus, note?: string) {
    const knownDuration = form.audioUrl === episode?.audioUrl ? episode.durationSeconds : null;
    const input: EpisodeInput = {
      ...form,
      durationSeconds: knownDuration ?? (form.audioUrl ? await readDuration(form.audioUrl) : null),
      publishedAt: fromDateTimeField(releaseDate),
    };

    const options = { status, openedAt, note };
    const result = await saveEpisode(showId, episode?.id ?? null, input, options);
    if ("error" in result) return result;
    setOpenedAt(result.updatedAt);
    setReleaseDate(toDateTimeField(result.publishedAt));
    if (!episode) router.push(`/studio/podcasts/${showId}/episodes/${result.id}`);
  }

  return (
    <>
      <form id={formId} onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-6">
        <TextField
          id="title"
          label="Title"
          required
          maxLength={200}
          value={form.title}
          onChange={(event) => set("title", event.target.value)}
          className="text-lg"
        />
        <Field
          id="summary"
          label="Summary"
          hint="One or two sentences, shown in lists and in podcast apps."
        >
          <Textarea
            id="summary"
            aria-describedby="summary-hint"
            maxLength={500}
            rows={2}
            value={form.summary}
            onChange={(event) => set("summary", event.target.value)}
          />
        </Field>

        <TextField
          id="audioUrl"
          label="Audio link"
          hint="A direct link to an .mp3 or .m4a file. Apple Podcasts and Spotify only carry episodes that have audio."
          value={form.audioUrl}
          onChange={(event) => set("audioUrl", event.target.value.trim())}
          {...httpsField}
        />
        {form.audioUrl.startsWith("https://") && (
          // preload="none" so half-typed addresses aren't requested.
          <audio controls preload="none" src={form.audioUrl} className="-mt-2 w-full" />
        )}
        <TextField
          id="youtubeUrl"
          label="YouTube link"
          hint="Optional. The video plays on the episode's page."
          placeholder="https://www.youtube.com/watch?v=…"
          maxLength={500}
          value={form.youtubeUrl}
          onChange={(event) => set("youtubeUrl", event.target.value)}
        />

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-4">
            <TextField
              id="releaseDate"
              label="Release date (Bangladesh time)"
              type="datetime-local"
              hint="Leave this empty to release the episode as soon as you publish. With a later time, it stays hidden until then."
              value={releaseDate}
              onChange={(event) => setReleaseDate(event.target.value)}
              className="sm:max-w-64"
            />
          </div>
          <TextField
            id="seasonNumber"
            label="Season"
            type="number"
            min={1}
            max={999}
            value={form.seasonNumber ?? ""}
            onChange={(event) => set("seasonNumber", toNumber(event.target.value))}
          />
          <TextField
            id="episodeNumber"
            label="Episode number"
            type="number"
            min={1}
            max={99999}
            value={form.episodeNumber ?? ""}
            onChange={(event) => set("episodeNumber", toNumber(event.target.value))}
          />
          <div className="col-span-2">
            <Field id="episodeType" label="Type">
              <Select
                id="episodeType"
                value={form.episodeType}
                onChange={(event) =>
                  set("episodeType", event.target.value as EpisodeInput["episodeType"])
                }
              >
                <option value="full">Full episode</option>
                <option value="trailer">Trailer</option>
                <option value="bonus">Bonus</option>
              </Select>
            </Field>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-semibold text-[#46454A]">Show notes</p>
          <TiptapEditor
            compact
            content={episode?.notesJson?.type ? episode.notesJson : undefined}
            onChange={(json) => set("notesJson", json)}
            canUploadImages={canUploadImages}
          />
        </div>

        <CoverField
          id="imageUrl"
          label="Episode cover"
          hint="Optional. Without one, the show's cover is used."
          value={form.imageUrl}
          onChange={(url) => set("imageUrl", url)}
          canUpload={canUploadImages}
        />
        <CheckboxField
          id="isExplicit"
          label="Contains strong language or adult content"
          checked={form.isExplicit}
          onChange={(checked) => set("isExplicit", checked)}
        />
      </form>
      <PostActions
        {...actions}
        formId={formId}
        canPublish={canPublish}
        deletion={
          episode && canDelete
            ? {
                title: "Delete this episode?",
                text: "This can’t be undone.",
                onConfirm: async () => {
                  const result = await deleteEpisode(episode.id);
                  if ("error" in result) return result;
                  router.push(`/studio/podcasts/${showId}`);
                },
              }
            : undefined
        }
      />
    </>
  );
}
