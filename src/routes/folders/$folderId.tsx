import { createFileRoute } from "@tanstack/react-router";
import FolderContent from "@/components/filesystem/FolderContent";
import { Id } from "@/convex/_generated/dataModel";

export const Route = createFileRoute("/folders/$folderId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { folderId } = Route.useParams();

  return <FolderContent containerId={folderId as Id<"folders">} />;
}
