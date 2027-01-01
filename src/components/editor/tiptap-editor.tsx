"use client";

import { useRef, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import Placeholder from "@tiptap/extension-placeholder";
import { articleExtensions } from "@/lib/articles/extensions";
import { langOfBody } from "@/lib/lang";
import { uploadPhoto } from "@/lib/media/upload";
import { cn } from "@/lib/cn";

export function TiptapEditor({
  content,
  onChange,
  canUploadImages = false,
  compact = false,
}: {
  content?: Record<string, unknown>;
  onChange: (json: Record<string, unknown>) => void;
  canUploadImages?: boolean;
  /** For notes rather than articles: shorter, and without the drop cap. */
  compact?: boolean;
}) {
  const editor = useEditor({
    extensions: [
      ...articleExtensions,
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: content ?? "",
    immediatelyRender: false,
    // Moving the cursor changes which toolbar buttons are on.
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => {
      // Cloned, because the editor's objects for headings, links and pictures have no
      // prototype, and React doesn't send such objects to a Server Action.
      onChange(structuredClone(editor.getJSON()));
    },
    editorProps: {
      attributes: {
        class: cn(
          "prose-article focus:outline-none",
          compact ? "no-drop-cap min-h-[160px]" : "min-h-[400px]"
        ),
      },
    },
  });

  if (!editor) return null;

  return (
    <div className="rounded-lg border border-black/15">
      <Toolbar editor={editor} canUploadImages={canUploadImages} />
      {/* Bangla looks the way it will on the site, which has no drop cap for it. */}
      <div lang={langOfBody(editor.getText())} className="px-4 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  active,
  label,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "rounded px-2 py-1 text-sm font-semibold text-muted hover:bg-black/[0.05] hover:text-ink",
        active && "bg-black/[0.06] text-ink"
      )}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor, canUploadImages }: { editor: Editor; canUploadImages: boolean }) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    const result = await uploadPhoto(file);
    setUploading(false);

    if ("error" in result) {
      window.alert(result.error);
      return;
    }
    editor.chain().focus().setImage({ src: result.url }).run();
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-black/10 px-2 py-1.5">
      <ToolbarButton
        label="Bold"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        B
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <span className="italic">I</span>
      </ToolbarButton>
      <ToolbarButton
        label="Strikethrough"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <span className="line-through">S</span>
      </ToolbarButton>
      <div className="mx-1 h-4 w-px bg-black/10" />
      <ToolbarButton
        label="Heading 2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        H2
      </ToolbarButton>
      <ToolbarButton
        label="Heading 3"
        active={editor.isActive("heading", { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        H3
      </ToolbarButton>
      <div className="mx-1 h-4 w-px bg-black/10" />
      <ToolbarButton
        label="Bullet list"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        •—
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        1.
      </ToolbarButton>
      <ToolbarButton
        label="Quote"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        ❝
      </ToolbarButton>
      <div className="mx-1 h-4 w-px bg-black/10" />
      <ToolbarButton
        label="Link"
        active={editor.isActive("link")}
        onClick={() => {
          const url = window.prompt("Link URL");
          if (url === null) return;
          if (url === "") {
            editor.chain().focus().unsetLink().run();
            return;
          }
          editor.chain().focus().setLink({ href: url }).run();
        }}
      >
        🔗
      </ToolbarButton>
      {canUploadImages && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleFileChange}
        />
      )}
      <ToolbarButton
        label={uploading ? "Uploading…" : "Image"}
        onClick={() => {
          if (canUploadImages) {
            fileInputRef.current?.click();
            return;
          }
          const url = window.prompt("Image URL");
          if (!url) return;
          editor.chain().focus().setImage({ src: url }).run();
        }}
      >
        🖼
      </ToolbarButton>
      <div className="mx-1 h-4 w-px bg-black/10" />
      <ToolbarButton label="Undo" onClick={() => editor.chain().focus().undo().run()}>
        ↶
      </ToolbarButton>
      <ToolbarButton label="Redo" onClick={() => editor.chain().focus().redo().run()}>
        ↷
      </ToolbarButton>
    </div>
  );
}
