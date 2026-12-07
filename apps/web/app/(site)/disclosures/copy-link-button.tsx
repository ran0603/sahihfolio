"use client";

import { Copy } from "lucide-react";

export function CopyLinkButton({ url }: { url: string }) {
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      data-act="copy-sec"
      data-sec=""
      onClick={() => navigator.clipboard.writeText(url)}
    >
      <Copy className="1c" width={18} height={18} /> Copy link
    </button>
  );
}
