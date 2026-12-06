"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { useTranslations } from "@/components/locale-provider";

export function ShareProfileButton({
  handle,
  fullName,
  className = "button button--secondary",
  label,
}: {
  handle: string;
  fullName: string;
  className?: string;
  label?: string;
}) {
  const t = useTranslations("publicProfile");
  const [status, setStatus] = useState("");
  const [manualLink, setManualLink] = useState("");

  async function shareProfile() {
    const url = `${window.location.origin}/profile/${encodeURIComponent(handle)}`;
    setStatus("");
    setManualLink("");
    if (navigator.share) {
      try {
        await navigator.share({
          title: t("shareTitle", { name: fullName }),
          text: t("shareText", { name: fullName }),
          url,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      if (!navigator.clipboard?.writeText) {
        setManualLink(url);
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus(t("profileLinkCopied"));
    } catch {
      setManualLink(url);
    }
  }

  return (
    <span className="share-profile-control">
      <button className={className} type="button" onClick={shareProfile}>
        <Share2 size={17} aria-hidden="true" /> {label ?? t("shareProfile")}
      </button>
      {status ? <span className="form-helper" role="status">{status}</span> : null}
      {manualLink ? (
        <input
          aria-label={t("profileLink")}
          className="input share-profile-fallback"
          dir="ltr"
          readOnly
          value={manualLink}
          onFocus={(event) => event.currentTarget.select()}
        />
      ) : null}
    </span>
  );
}
