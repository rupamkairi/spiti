import { useQuery } from "convex/react";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api";
import CardBase from "../cards/CardBase";
import CreateNodeModal from "./CreateNodeModal";
import Button from "../editors/Buttons";

export default function RoomsView() {
  const rooms = useQuery(api.functions.folder.listRooms);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  if (rooms === undefined) {
    return (
      <div className="flex justify-center p-8">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Rooms</h1>
        <Button
          className="btn btn-primary"
          onClick={() => setIsCreateOpen(true)}
        >
          New Room
        </Button>
      </div>

      {rooms.length === 0 ? (
        <div className="text-center py-12 bg-base-200 rounded-lg border-2 border-dashed border-base-300">
          <p className="text-base-content/60">No rooms yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {rooms.map((room) => (
            <Link
              key={room._id}
              to="/rooms/$roomId"
              params={{ roomId: room._id }}
              className="block group"
            >
              <CardBase id={room._id} title={room.name} />
            </Link>
          ))}
        </div>
      )}

      <CreateNodeModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        parentId={null}
      />
    </div>
  );
}
