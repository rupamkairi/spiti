import { useQuery } from "convex/react";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api";
import CreateNodeModal from "./CreateNodeModal";
import Button from "../editors/Buttons";
import Icon from "../ui/Icon";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import { formatDate, useDocumentTitle } from "@/lib/format";
import {
  customThemeStyle,
  resolveContainerTheme,
} from "@/lib/containerTheme";
import { useTheme } from "@/lib/theme";

export default function RoomsView() {
  useDocumentTitle("Rooms");
  const { resolvedTheme } = useTheme();
  const mode = resolvedTheme === "dusk" ? "dark" : "light";
  const rooms = useQuery(api.functions.folder.listRooms);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Rooms"
        description="Shared spaces for the house. Each room keeps its own folders and files and has its own access settings."
        actions={
          <Button
            className="btn btn-primary gap-2"
            onClick={() => setIsCreateOpen(true)}
          >
            <Icon name="plus" size={16} />
            New room
          </Button>
        }
      />

      {rooms === undefined ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="skeleton h-[76px] rounded-xl" />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <EmptyState
          icon="door"
          title="No rooms yet"
          description="Rooms are the shared spaces of the house. Create one for a part of household life — the hall, the study, the kitchen."
        >
          <Button
            className="btn btn-primary gap-2"
            onClick={() => setIsCreateOpen(true)}
          >
            <Icon name="plus" size={16} />
            Create the first room
          </Button>
        </EmptyState>
      ) : (
        <ul className="-mx-3 divide-y divide-base-300/60">
          {rooms.map((room) => {
            const isHall = room.slug === "hall";
            const applied = resolveContainerTheme(
              room.theme,
              room.themeCustom,
              null,
            );
            const preset =
              applied?.kind === "preset" ? applied.id : undefined;
            const customStyle =
              applied?.kind === "custom"
                ? customThemeStyle({
                    base: applied.config.base,
                    accent: applied.config.accent,
                    mode,
                    variant: "tile",
                  })
                : undefined;
            return (
              <li key={room._id}>
                <Link
                  to="/rooms/$roomId"
                  params={{ roomId: room._id }}
                  data-container-theme={preset}
                  style={customStyle}
                  className="group flex items-center gap-4 rounded-xl px-3 py-5 transition-colors hover:bg-base-200/60"
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors group-hover:border-primary/30 group-hover:bg-primary/10 group-hover:text-primary ${
                      applied
                        ? "border-primary/25 bg-primary/10 text-primary"
                        : "border-base-300/70 bg-base-200/60 text-base-content/65"
                    }`}
                  >
                    <Icon name={isHall ? "home" : "door"} size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-lg font-semibold tracking-[-0.01em]">
                      {room.name}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-base-content/65">
                      {isHall
                        ? "The front door of the house"
                        : `Shared room · Created ${formatDate(room.createdAt)}`}
                    </span>
                  </span>
                  <span className="hidden items-center gap-1.5 text-sm font-medium text-base-content/65 transition-colors group-hover:text-primary sm:flex">
                    Open
                    <Icon
                      name="arrowRight"
                      size={16}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                  <Icon
                    name="chevronRight"
                    size={18}
                    className="text-base-content/35 sm:hidden"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <CreateNodeModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        parentId={null}
      />
    </div>
  );
}
