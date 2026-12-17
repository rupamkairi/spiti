import { createFileRoute } from "@tanstack/react-router";
import FolderContent from "@/components/filesystem/FolderContent";
import { Id } from "@/convex/_generated/dataModel";

export const Route = createFileRoute("/rooms/$roomId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { roomId } = Route.useParams();

  return <FolderContent containerId={roomId as Id<"folders">} />;
}
