import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Button from "@/components/editors/Buttons";
import { calculateAge, formatAge } from "@/lib/profile";

export const Route = createFileRoute("/users/")({
  component: UsersPage,
});

type Role = "owner" | "member";

function UsersPage() {
  const currentUser = useQuery(api.functions.user.currentUser);
  const members = useQuery(api.functions.user.listMembers);
  const setMemberRole = useMutation(api.functions.user.setMemberRole);

  const [roleError, setRoleError] = useState<string | null>(null);
  const [savingRoleFor, setSavingRoleFor] = useState<Id<"users"> | null>(
    null,
  );

  if (currentUser === undefined || members === undefined) {
    return (
      <div className="flex justify-center p-8">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (currentUser === null) {
    return null;
  }

  const isOwner = currentUser.role === "owner";
  const ownerCount = members.filter((member) => member.role === "owner").length;

  const handleRoleChange = (userId: Id<"users">, role: Role) => {
    setSavingRoleFor(userId);
    setRoleError(null);
    void setMemberRole({ userId, role })
      .catch((err: unknown) => {
        setRoleError(
          err instanceof Error ? err.message : "Failed to update role",
        );
      })
      .finally(() => setSavingRoleFor(null));
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="mt-1 text-sm text-base-content/60">
          Manage your profile and the people who can access this house.
        </p>
      </div>

      <ProfileSection
        key={currentUser._id}
        initialName={currentUser.name ?? ""}
        initialNickname={currentUser.nickname ?? ""}
        initialBirthday={currentUser.birthday ?? ""}
        username={currentUser.username ?? currentUser.email ?? "Unknown"}
        role={currentUser.role}
      />

      {isOwner && <AddMemberSection />}

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">House members</h2>
            <p className="text-sm text-base-content/60">
              {members.length} {members.length === 1 ? "member" : "members"}
            </p>
          </div>
        </div>

        {roleError && (
          <div className="alert alert-error text-sm">
            <span>{roleError}</span>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-base-200 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Birthday / Age</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const isSelf = member._id === currentUser._id;
                const isOnlyOwner =
                  member.role === "owner" && ownerCount <= 1;
                const roleDisabled =
                  !isOwner || savingRoleFor !== null || isOnlyOwner;

                return (
                  <tr key={member._id}>
                    <td>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {member.nickname ?? member.name ?? "Unnamed member"}
                          </span>
                          {isSelf && (
                            <span className="badge badge-outline badge-sm">
                              You
                            </span>
                          )}
                        </div>
                        {(member.nickname || member.name) && (
                          <span className="text-xs text-base-content/50">
                            {member.nickname && member.name
                              ? member.name
                              : member.nickname
                                ? "No full name"
                                : "No nickname"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="text-base-content/60">
                      {member.username ?? "—"}
                    </td>
                    <td>
                      {member.birthday ? (
                        <div className="flex flex-col gap-0.5">
                          <span>{member.birthday}</span>
                          <span className="text-xs text-base-content/60">
                            {formatAge(calculateAge(member.birthday))}
                          </span>
                        </div>
                      ) : (
                        <span className="text-base-content/40">—</span>
                      )}
                    </td>
                    <td>
                      {isOwner ? (
                        <select
                          className="select select-bordered select-sm"
                          value={member.role}
                          onChange={(e) =>
                            handleRoleChange(
                              member._id,
                              e.target.value as Role,
                            )
                          }
                          disabled={roleDisabled}
                          title={
                            isOnlyOwner
                              ? "At least one house owner is required"
                              : undefined
                          }
                        >
                          <option value="member">Member</option>
                          <option value="owner">Owner</option>
                        </select>
                      ) : (
                        <span
                          className={`badge badge-sm ${
                            member.role === "owner"
                              ? "badge-primary"
                              : "badge-ghost"
                          }`}
                        >
                          {member.role === "owner" ? "Owner" : "Member"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {isOwner && (
          <p className="text-xs text-base-content/60">
            Owners can add members, assign starting passwords, and promote or
            demote roles. House owners do not automatically get access to
            private content.
          </p>
        )}
      </section>
    </div>
  );
}

function ProfileSection({
  initialName,
  initialNickname,
  initialBirthday,
  username,
  role,
}: {
  initialName: string;
  initialNickname: string;
  initialBirthday: string;
  username: string;
  role: Role;
}) {
  const updateProfile = useMutation(api.functions.user.updateProfile);
  const [name, setName] = useState(initialName);
  const [nickname, setNickname] = useState(initialNickname);
  const [birthday, setBirthday] = useState(initialBirthday);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  const previewAge = calculateAge(birthday);
  const today = new Date().toISOString().slice(0, 10);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileError(null);
    setProfileSaved(false);

    void updateProfile({ name, nickname, birthday })
      .then(() => setProfileSaved(true))
      .catch((err: unknown) => {
        setProfileError(
          err instanceof Error ? err.message : "Failed to update profile",
        );
      })
      .finally(() => setIsSavingProfile(false));
  };

  return (
    <section className="card bg-base-100 shadow-sm border border-base-200">
      <div className="card-body">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="card-title text-lg">Your profile</h2>
          <span
            className={`badge ${
              role === "owner" ? "badge-primary" : "badge-ghost"
            }`}
          >
            {role === "owner" ? "Owner" : "Member"}
          </span>
        </div>
        <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
          <div className="form-control">
            <label className="label" htmlFor="profile-name">
              <span className="label-text">Name</span>
            </label>
            <input
              id="profile-name"
              type="text"
              className="input input-bordered w-full"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setProfileSaved(false);
              }}
              placeholder="Your full name"
              maxLength={80}
              required
              disabled={isSavingProfile}
            />
          </div>
          <div className="form-control">
            <label className="label" htmlFor="profile-nickname">
              <span className="label-text">Nickname</span>
            </label>
            <input
              id="profile-nickname"
              type="text"
              className="input input-bordered w-full"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setProfileSaved(false);
              }}
              placeholder="What people call you"
              maxLength={50}
              disabled={isSavingProfile}
            />
          </div>
          <div className="form-control">
            <label className="label" htmlFor="profile-birthday">
              <span className="label-text">Birthday</span>
            </label>
            <input
              id="profile-birthday"
              type="date"
              className="input input-bordered w-full"
              value={birthday}
              max={today}
              onChange={(e) => {
                setBirthday(e.target.value);
                setProfileSaved(false);
              }}
              disabled={isSavingProfile}
            />
            <p className="mt-1 text-xs text-base-content/60">
              {birthday
                ? previewAge !== null
                  ? `Age: ${formatAge(previewAge)}`
                  : "Enter a valid birthday to calculate age."
                : "Add a birthday to display your age."}
            </p>
          </div>
          <div className="text-sm text-base-content/60">
            Signed in as{" "}
            <span className="font-medium text-base-content">{username}</span>
          </div>
          {profileError && (
            <div className="alert alert-error text-sm">
              <span>{profileError}</span>
            </div>
          )}
          {profileSaved && (
            <div className="alert alert-success text-sm">
              <span>Profile updated.</span>
            </div>
          )}
          <Button
            type="submit"
            className="btn btn-primary"
            disabled={isSavingProfile || !name.trim()}
          >
            {isSavingProfile ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              "Save profile"
            )}
          </Button>
        </form>
      </div>
    </section>
  );
}

function AddMemberSection() {
  const addMember = useMutation(api.functions.user.addMember);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedEmail, setAddedEmail] = useState<string | null>(null);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdding(true);
    setError(null);
    setAddedEmail(null);

    void addMember({ name, email, password })
      .then(() => {
        setAddedEmail(email.trim().toLowerCase());
        setName("");
        setEmail("");
        setPassword("");
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to add member");
      })
      .finally(() => setIsAdding(false));
  };

  return (
    <section className="card bg-base-100 shadow-sm border border-base-200">
      <div className="card-body">
        <div>
          <h2 className="card-title text-lg">Add member</h2>
          <p className="mt-1 text-sm text-base-content/60">
            Create an account for someone in the house. They can sign in with
            this email and password.
          </p>
        </div>
        <form onSubmit={handleAddMember} className="space-y-4 max-w-md">
          <div className="form-control">
            <label className="label" htmlFor="add-member-name">
              <span className="label-text">Name (optional)</span>
            </label>
            <input
              id="add-member-name"
              type="text"
              className="input input-bordered w-full"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Member's name"
              maxLength={80}
              disabled={isAdding}
            />
          </div>
          <div className="form-control">
            <label className="label" htmlFor="add-member-email">
              <span className="label-text">Email</span>
            </label>
            <input
              id="add-member-email"
              type="email"
              className="input input-bordered w-full"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member@example.com"
              autoComplete="off"
              required
              disabled={isAdding}
            />
          </div>
          <div className="form-control">
            <label className="label" htmlFor="add-member-password">
              <span className="label-text">Temporary password</span>
            </label>
            <input
              id="add-member-password"
              type="text"
              className="input input-bordered w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 10 characters"
              autoComplete="new-password"
              minLength={10}
              maxLength={100}
              required
              disabled={isAdding}
            />
            <p className="mt-1 text-xs text-base-content/60">
              Share this password with the member so they can sign in.
            </p>
          </div>
          {error && (
            <div className="alert alert-error text-sm">
              <span>{error}</span>
            </div>
          )}
          {addedEmail && (
            <div className="alert alert-success text-sm">
              <span>
                Member added. They can now sign in with {addedEmail}.
              </span>
            </div>
          )}
          <Button
            type="submit"
            className="btn btn-primary"
            disabled={
              isAdding ||
              !email.trim() ||
              password.length < 10
            }
          >
            {isAdding ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              "Add member"
            )}
          </Button>
        </form>
      </div>
    </section>
  );
}
