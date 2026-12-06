"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useTranslations } from "@/components/locale-provider";
import type { FarmDetails } from "./farm-details";
import { saveFarmDetailsAction } from "./farm-details-actions";

const maximumLinks = 6;
const subscribeToHydration = () => () => {};

export function FarmDetailsForm({ details }: { details: FarmDetails | null }) {
  const t = useTranslations("settings");
  const common = useTranslations("common");
  const [links, setLinks] = useState(() =>
    (details?.verificationLinks ?? []).map((link, index) => ({
      ...link,
      id: String(index),
    })),
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);

  function updateLink(id: string, field: "label" | "url", value: string) {
    setLinks((current) =>
      current.map((link) => link.id === id ? { ...link, [field]: value } : link),
    );
  }

  return (
    <form
      className="card settings-card form-stack"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setError("");
        setMessage("");
        startTransition(async () => {
          const result = await saveFarmDetailsAction({
            farmAddress: form.get("farmAddress"),
            googleMapsUrl: form.get("googleMapsUrl"),
            contactPhone: form.get("contactPhone"),
            verificationLinks: links
              .map(({ label, url }) => ({ label: label.trim(), url: url.trim() }))
              .filter(({ label, url }) => label || url),
            showContactDetails: form.has("showContactDetails"),
            showConnections: form.has("showConnections"),
          });
          if (!result.ok) {
            setError(result.message ?? t("changesFailed"));
            return;
          }
          setMessage(t("changesSaved"));
        });
      }}
    >
      <div>
        <h2>{t("farmDetailsTitle")}</h2>
        <p className="form-helper">{t("farmDetailsHelp")}</p>
      </div>
      <label className="field">
        <span>{t("farmAddress")}</span>
        <textarea
          className="textarea"
          name="farmAddress"
          dir="auto"
          maxLength={300}
          defaultValue={details?.farmAddress ?? ""}
        />
      </label>
      <div className="form-row">
        <label className="field">
          <span>{t("googleMapsUrl")}</span>
          <input
            className="input"
            type="url"
            name="googleMapsUrl"
            maxLength={600}
            placeholder="https://maps.app.goo.gl/…"
            defaultValue={details?.googleMapsUrl ?? ""}
          />
        </label>
        <label className="field">
          <span>{t("farmPhone")}</span>
          <input
            className="input"
            type="tel"
            name="contactPhone"
            maxLength={40}
            placeholder="+91 …"
            defaultValue={details?.contactPhone ?? ""}
          />
        </label>
      </div>
      <label className="checkbox-row">
        <input type="checkbox" name="showContactDetails" defaultChecked={details?.showContactDetails} />
        <span>{t("showFarmContact")}</span>
      </label>
      <label className="checkbox-row">
        <input type="checkbox" name="showConnections" defaultChecked={details?.showConnections} />
        <span>{t("showFarmConnections")}</span>
      </label>
      <fieldset className="role-fieldset social-fields">
        <legend>{t("farmLinksTitle")}</legend>
        <p className="form-helper">{t("farmLinksHelp")}</p>
        {links.map((link, index) => (
          <div className="form-row" key={link.id}>
            <label className="field">
              <span>{t("farmLinkLabel", { index: index + 1 })}</span>
              <input
                className="input"
                maxLength={80}
                value={link.label}
                onChange={(event) => updateLink(link.id, "label", event.target.value)}
              />
            </label>
            <label className="field">
              <span>{t("farmLinkUrl", { index: index + 1 })}</span>
              <input
                className="input"
                type="url"
                maxLength={600}
                placeholder="https://"
                value={link.url}
                onChange={(event) => updateLink(link.id, "url", event.target.value)}
              />
            </label>
            <div>
              <button
                className="button button--ghost"
                type="button"
                onClick={() => setLinks((current) => current.filter((item) => item.id !== link.id))}
              >
                {t("removeFarmLink", { index: index + 1 })}
              </button>
            </div>
          </div>
        ))}
        {links.length < maximumLinks ? (
          <div>
            <button
              className="button button--secondary"
              type="button"
              onClick={() => {
                const id = crypto.randomUUID();
                setLinks((current) => [...current, { id, label: "", url: "" }]);
              }}
            >
              {t("addFarmLink")}
            </button>
          </div>
        ) : null}
      </fieldset>
      <div>
        <button className="button" type="submit" disabled={!hydrated || isPending}>
          {isPending ? common("saving") : t("saveFarmDetails")}
        </button>
      </div>
      {message ? <p className="form-helper" role="status">{message}</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </form>
  );
}
