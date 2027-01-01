"use client";

import { CopyButton } from "@/components/editor/copy-button";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";

export function BackupCodes({ codes }: { codes: string[] }) {
  function handleDownload() {
    const text = `${SITE_NAME}: backup codes for two-step sign-in\r\nEach code works once.\r\n\r\n${codes.join("\r\n")}\r\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "daily-akhbar-backup-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="w-full max-w-sm">
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border border-line px-5 py-4 text-[17px] tabular-nums tracking-wider">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="mt-3 flex gap-3">
        <CopyButton text={codes.join("\n")} />
        <Button type="button" variant="secondary" onClick={handleDownload}>
          Download
        </Button>
      </div>
    </div>
  );
}
