import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "@/convex/_generated/api";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const hall = useQuery(api.functions.folder.getHallRoom);

  useEffect(() => {
    if (hall === undefined) return;
    if (hall) {
      void navigate({
        to: "/rooms/$roomId",
        params: { roomId: hall._id },
        replace: true,
      });
    } else {
      void navigate({ to: "/rooms", replace: true });
    }
  }, [hall, navigate]);

  return (
    <div className="flex justify-center p-8">
      <span className="loading loading-spinner loading-lg"></span>
    </div>
  );
}
