import { getAuthUserId } from "@convex-dev/auth/server";
import { createFunctionHandle } from "convex/server";
import { v } from "convex/values";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";

const MIN_PASSWORD_LENGTH = 10;

function calculateAge(birthday: string | null | undefined): number | null {
  if (!birthday) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const now = new Date();
  let age = now.getUTCFullYear() - year;
  const currentMonth = now.getUTCMonth() + 1;
  const currentDay = now.getUTCDate();
  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

function validateBirthday(birthday: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday);
  if (!match) return "Birthday must use YYYY-MM-DD format";

  const date = new Date(`${birthday}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== birthday
  ) {
    return "Birthday is not a valid date";
  }

  const now = new Date();
  if (date.getTime() > now.getTime()) {
    return "Birthday cannot be in the future";
  }
  if (now.getUTCFullYear() - date.getUTCFullYear() > 150) {
    return "Please enter a valid birthday";
  }
  return null;
}

function usernameErrorMessage(userError: {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
}): string {
  switch (userError.error) {
    case "USERNAME_TOO_SHORT":
      return `Email must be at least ${userError.minimumLength} characters.`;
    case "USERNAME_TOO_LONG":
      return `Email must be at most ${userError.maximumLength} characters.`;
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Email cannot start or end with a space.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "That email contains characters that are not allowed.";
    case "USERNAME_TAKEN":
      return "That email already belongs to a family member.";
    default:
      return "Could not create that account.";
  }
}

function passwordErrorMessage(userError: {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
}): string {
  switch (userError.error) {
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${userError.minimumLength} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Password must be at most ${userError.maximumLength} characters.`;
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password cannot start or end with a space.";
    case "PASSWORD_TOO_COMMON":
      return "That password is too common. Choose a stronger one.";
    default:
      return "Could not set that password.";
  }
}

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const user = await ctx.db.get("users", userId);
    if (user === null) return null;

    // The identifier the user signed in with lives in the username component.
    const username = await ctx.runQuery(
      components.authUsername.public.getUsername,
      { userId },
    );

    return {
      ...user,
      username,
      nickname: user.nickname ?? null,
      birthday: user.birthday ?? null,
    };
  },
});

export const listMembers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthenticated");
    }

    const users = await ctx.db.query("users").collect();
    const members = await Promise.all(
      users.map(async (user) => {
        const username = await ctx.runQuery(
          components.authUsername.public.getUsername,
          { userId: user._id },
        );
        return {
          _id: user._id,
          name: user.name ?? null,
          nickname: user.nickname ?? null,
          birthday: user.birthday ?? null,
          username,
          role: user.role,
        };
      }),
    );

    members.sort((a, b) => {
      if (a.role !== b.role) return a.role === "owner" ? -1 : 1;
      return (a.name ?? a.username ?? "").localeCompare(
        b.name ?? b.username ?? "",
      );
    });
    return members;
  },
});

export const updateProfile = mutation({
  args: {
    name: v.string(),
    nickname: v.optional(v.string()),
    birthday: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthenticated");
    }

    const name = args.name.trim();
    if (!name) {
      throw new Error("Name is required");
    }
    if (name.length > 80) {
      throw new Error("Name must be 80 characters or fewer");
    }

    const nickname = args.nickname?.trim() ?? "";
    if (nickname.length > 50) {
      throw new Error("Nickname must be 50 characters or fewer");
    }

    const birthday = args.birthday?.trim() ?? "";
    if (birthday) {
      const birthdayError = validateBirthday(birthday);
      if (birthdayError) {
        throw new Error(birthdayError);
      }
    }

    await ctx.db.patch("users", userId, {
      name,
      nickname: nickname || null,
      birthday: birthday || null,
    });
    return {
      name,
      nickname: nickname || null,
      birthday: birthday || null,
      age: calculateAge(birthday || null),
    };
  },
});

export const addMember = mutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.optional(v.string()),
  },
  returns: v.object({ userId: v.id("users") }),
  handler: async (ctx, args): Promise<{ userId: Id<"users"> }> => {
    const callerId = await getAuthUserId(ctx);
    if (callerId === null) {
      throw new Error("Unauthenticated");
    }

    const caller = await ctx.db.get("users", callerId);
    if (!caller) {
      throw new Error("Unauthenticated");
    }
    if (caller.role !== "owner") {
      throw new Error("Only the House Owner can add family members");
    }

    const email = args.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address");
    }

    const password = args.password;
    const passwordLength = [...password].length;
    if (passwordLength < MIN_PASSWORD_LENGTH) {
      throw new Error(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      );
    }
    if (passwordLength > 100) {
      throw new Error("Password must be at most 100 characters.");
    }
    if (/^\s|\s$/u.test(password)) {
      throw new Error("Password cannot start or end with a space.");
    }

    const name = args.name?.trim() ?? "";
    if (name.length > 80) {
      throw new Error("Name must be 80 characters or fewer");
    }

    const existing = await ctx.runQuery(
      components.authUsername.public.getUserIdByUsername,
      { username: email },
    );
    if (existing !== null) {
      throw new Error("That email already belongs to a family member");
    }

    const { userId } = await ctx.runMutation(
      components.auth.public._internal_dangerous_signUpWithoutSession,
      {
        claims: { method: "usernamePassword", profile: {} },
        createUserHandle: await createFunctionHandle(internal.users.createUser),
      },
    );

    const usernameResult = await ctx.runMutation(
      components.authUsername.public.setUsername,
      { userId, username: email },
    );
    if (!usernameResult.success) {
      throw new Error(usernameErrorMessage(usernameResult.userError));
    }

    const passwordResult = await ctx.runMutation(
      components.authPassword.public._internal_dangerous_setPassword,
      {
        userId,
        password,
        minimumLength: MIN_PASSWORD_LENGTH,
      },
    );
    if (!passwordResult.success) {
      throw new Error(passwordErrorMessage(passwordResult.userError));
    }

    await ctx.db.patch("users", userId as Id<"users">, {
      email,
      ...(name ? { name } : {}),
    });

    return { userId: userId as Id<"users"> };
  },
});

export const setMemberRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("owner"), v.literal("member")),
  },
  handler: async (ctx, args) => {
    const callerId = await getAuthUserId(ctx);
    if (callerId === null) {
      throw new Error("Unauthenticated");
    }

    const caller = await ctx.db.get("users", callerId);
    if (!caller) {
      throw new Error("Unauthenticated");
    }
    if (caller.role !== "owner") {
      throw new Error("Only the House Owner can manage family roles");
    }

    const target = await ctx.db.get("users", args.userId);
    if (!target) {
      throw new Error("Family member not found");
    }

    if (target.role === "owner" && args.role === "member") {
      const owners = await ctx.db.query("users").collect();
      const ownerCount = owners.filter((user) => user.role === "owner").length;
      if (ownerCount <= 1) {
        throw new Error("A house needs at least one House Owner");
      }
    }

    await ctx.db.patch("users", args.userId, { role: args.role });
    return { role: args.role };
  },
});
