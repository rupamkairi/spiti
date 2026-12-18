import { initialOf } from "@/lib/format";

export type AvatarPerson = {
  id: string;
  name: string;
  seed?: string;
};

const SIZES = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-7 w-7 text-[11px]",
  md: "h-8 w-8 text-xs",
} as const;

const TONES = [
  "bg-primary/15 text-primary",
  "bg-secondary/15 text-secondary",
  "bg-accent/15 text-accent",
  "bg-info/15 text-info",
  "bg-success/15 text-success",
] as const;

function toneFor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return TONES[hash % TONES.length];
}

export default function MemberAvatar({
  name,
  seed,
  size = "sm",
  className = "",
}: {
  name: string;
  seed?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      title={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${toneFor(seed ?? name)} ${SIZES[size]} ${className}`}
    >
      {initialOf(name)}
    </span>
  );
}

export function AvatarStack({
  people,
  max = 4,
  size = "sm",
  label,
  className = "",
}: {
  people: AvatarPerson[];
  max?: number;
  size?: keyof typeof SIZES;
  label?: string;
  className?: string;
}) {
  if (people.length === 0) return null;

  const visible = people.slice(0, max);
  const remaining = people.length - visible.length;
  const names = people.map((person) => person.name).join(", ");
  const ariaLabel = label ?? `People: ${names}`;

  return (
    <span
      role="img"
      aria-label={ariaLabel}
      className={`inline-flex shrink-0 items-center ${className}`}
    >
      <span className="flex items-center -space-x-1.5">
        {visible.map((person) => (
          <MemberAvatar
            key={person.id}
            name={person.name}
            seed={person.seed ?? person.id}
            size={size}
            className="ring-2 ring-base-100"
          />
        ))}
        {remaining > 0 && (
          <span
            title={`${remaining} more`}
            className={`inline-flex shrink-0 items-center justify-center rounded-full bg-base-200 font-semibold text-base-content/65 ring-2 ring-base-100 ${SIZES[size]}`}
          >
            +{remaining}
          </span>
        )}
      </span>
    </span>
  );
}
