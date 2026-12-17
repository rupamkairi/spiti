import { createFileRoute } from "@tanstack/react-router";
import RoomsView from "@/components/filesystem/RoomsView";

export const Route = createFileRoute("/rooms/")({
  component: RouteComponent,
});

function RouteComponent() {
  return <RoomsView />;
}
