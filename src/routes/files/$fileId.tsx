import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import RichTextObjectEditor from "@/components/editors/RichTextObjectEditor";
import { ObjectPreview } from "@/components/objects/ObjectPreview";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Button from "@/components/editors/Buttons";
import AccessDialog from "@/components/access/AccessDialog";

export const Route = createFileRoute("/files/$fileId")({
  component: RouteComponent,
});

function RouteComponent() {
  const fileId = Route.useParams().fileId as Id<"files">;
  const fileData = useQuery(api.functions.file.getFile, { fileId });

  if (fileData === undefined) {
    return <div>Loading...</div>;
  }

  return (
    <FileForm
      key={fileId}
      file={fileData.file}
      content={fileData.content}
      objectIds={fileData.objects.map((object) => object._id)}
      access={fileData.access}
    />
  );
}

type AccessGrant = {
  userId: Id<"users">;
  level: "view" | "edit";
};

type FileFormProps = {
  file: {
    _id: Id<"files">;
    name: string;
    ownerId: Id<"users">;
    visibility: "public" | "private";
    accessGrants: AccessGrant[];
  };
  content: {
    text: string;
    content: string;
    photos: string[];
    videos: string[];
    objectIds?: Id<"objects">[];
  } | null;
  objectIds: Id<"objects">[];
  access: "none" | "view" | "edit" | "owner";
};

function FileForm(props: FileFormProps) {
  const navigate = useNavigate();
  const editFile = useMutation(api.functions.file.editFile);
  const deleteFile = useMutation(api.functions.file.deleteFile);
  const [name, setName] = useState(props.file.name);
  const [text, setText] = useState(props.content?.text ?? "");
  const [contentJson, setContentJson] = useState<string>(
    props.content?.content ?? "",
  );
  const [isAccessOpen, setIsAccessOpen] = useState(false);

  const canEdit = props.access === "edit" || props.access === "owner";
  const isOwner = props.access === "owner";

  const handleSave = () => {
    void editFile({
      fileId: props.file._id,
      name,
      content: {
        text,
        content:
          contentJson ||
          JSON.stringify({
            type: "doc",
            content: [{ type: "paragraph" }],
          }),
        photos: props.content?.photos ?? [],
        videos: props.content?.videos ?? [],
        objectIds: props.content?.objectIds ?? [],
      },
    });
  };

  const handleDelete = () => {
    if (!confirm("Are you sure you want to delete this file?")) return;
    void deleteFile({ fileId: props.file._id }).then(() => {
      void navigate({ to: "/rooms" });
    });
  };

  return (
    <div className="space-y-4">
      <div className="text-sm">
        <Link to="/rooms" className="link link-hover text-base-content/60">
          ← Rooms
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-semibold">{props.file.name}</h1>
          <span
            className={`badge ${
              props.file.visibility === "public"
                ? "badge-success"
                : "badge-ghost"
            }`}
          >
            {props.file.visibility === "public" ? "Public" : "Private"}
          </span>
          {!canEdit && <span className="badge badge-outline">View only</span>}
        </div>

        <div className="flex items-center gap-2">
          {isOwner && (
            <>
              <Button
                className="btn btn-outline"
                onClick={() => setIsAccessOpen(true)}
              >
                Access
              </Button>
              <Button className="btn btn-error btn-outline" onClick={handleDelete}>
                Delete
              </Button>
            </>
          )}
          {canEdit && (
            <Button className="btn btn-primary" onClick={handleSave}>
              Save
            </Button>
          )}
        </div>
      </div>

      {canEdit && (
        <div className="form-control max-w-md">
          <label className="label">
            <span className="label-text">File name</span>
          </label>
          <input
            type="text"
            className="input input-bordered"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!canEdit}
          />
        </div>
      )}

      {props.objectIds.length > 0 && (
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <h2 className="card-title">Objects</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {props.objectIds.map((objectId) => (
                <ObjectPreview
                  key={objectId}
                  objectId={objectId}
                  size="medium"
                  showCaption={false}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="card bg-base-100 shadow-sm">
        <div className="card-body space-y-4">
          <RichTextObjectEditor
            value={contentJson}
            onChange={setContentJson}
            fileId={props.file._id}
            editable={canEdit}
          />
          <div className="form-control">
            <label className="label">
              <span className="label-text">Plain text summary</span>
            </label>
            <EditText text={text} onChange={setText} readOnly={!canEdit} />
          </div>
        </div>
      </div>

      {isAccessOpen && (
        <AccessDialog
          targetType="file"
          targetId={props.file._id}
          ownerId={props.file.ownerId}
          visibility={props.file.visibility}
          accessGrants={props.file.accessGrants}
          onClose={() => setIsAccessOpen(false)}
        />
      )}
    </div>
  );
}

type EditTextProps = {
  text: string;
  onChange: (text: string) => void;
  readOnly?: boolean;
};

function EditText(props: EditTextProps) {
  return (
    <div>
      <textarea
        value={props.text}
        className="textarea"
        readOnly={props.readOnly}
        onChange={(e) => {
          props.onChange(e.target.value);
        }}
      ></textarea>
    </div>
  );
}
