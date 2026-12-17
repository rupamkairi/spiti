import { createFileRoute } from "@tanstack/react-router";
import ObjectUpload from "@/components/objects/ObjectUpload";
import LinkUpload from "@/components/objects/LinkUpload";
import ObjectList from "@/components/objects/ObjectList";
import { useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import { useDocumentTitle } from "@/lib/format";

export const Route = createFileRoute("/objects/")({
  component: ObjectsPage,
});

function ObjectsPage() {
  useDocumentTitle("Objects");
  const [activeTab, setActiveTab] = useState<"upload" | "link">("upload");

  const tabClass = (active: boolean) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-base-100 text-base-content shadow-sm"
        : "text-base-content/65 hover:text-base-content"
    }`;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Objects"
        description="Images, videos, audio and links that live in your house. Attach them to any file."
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start">
        <aside className="rounded-2xl border border-base-300/70 bg-base-100 p-4">
          <div
            role="tablist"
            aria-label="Add an object"
            className="grid grid-cols-2 gap-1 rounded-xl bg-base-200/70 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "upload"}
              className={tabClass(activeTab === "upload")}
              onClick={() => setActiveTab("upload")}
            >
              Upload
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "link"}
              className={tabClass(activeTab === "link")}
              onClick={() => setActiveTab("link")}
            >
              Add link
            </button>
          </div>

          <div className="mt-5">
            {activeTab === "upload" ? <ObjectUpload /> : <LinkUpload />}
          </div>
        </aside>

        <section
          className="min-w-0 space-y-4"
          aria-labelledby="library-heading"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2
              id="library-heading"
              className="font-display text-xl font-semibold"
            >
              Library
            </h2>
            <p className="text-sm text-base-content/65">
              Your uploads and links
            </p>
          </div>
          <ObjectList />
        </section>
      </div>
    </div>
  );
}
