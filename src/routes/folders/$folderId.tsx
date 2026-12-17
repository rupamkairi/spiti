import { createFileRoute } from "@tanstack/react-router";
import FolderView from "@/components/filesystem/FolderView";
import { Id } from "@/convex/_generated/dataModel";

export const Route = createFileRoute("/folders/$folderId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { folderId } = Route.useParams();

  return <FolderView containerId={folderId as Id<"folders">} />;
}
