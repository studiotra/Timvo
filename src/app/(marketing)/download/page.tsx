import type { Metadata } from "next";
import { DesktopDownloadPage } from "@/components/desktop-download-page";
import { getDesktopDownloadLinks } from "@/lib/desktop/download-access";

export const metadata: Metadata = {
  title: "Desktop beta — Timvo",
  description: "Download the Timvo desktop timer beta for macOS and Windows, and send feedback.",
};

export default function DownloadPage() {
  const links = getDesktopDownloadLinks();

  return (
    <DesktopDownloadPage
      macUrl={links.macUrl}
      winUrl={links.winUrl}
      releasesUrl={links.releasesUrl}
      versionLabel={links.versionLabel}
    />
  );
}
