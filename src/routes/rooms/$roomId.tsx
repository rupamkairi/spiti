import { createFileRoute } from "@tanstack/react-router";
import RoomView from "@/components/filesystem/RoomView";
import { Id } from "@/convex/_generated/dataModel";

export const Route = createFileRoute("/rooms/$roomId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { roomId } = Route.useParams();

  return <RoomView containerId={roomId as Id<"folders">} />;
}
