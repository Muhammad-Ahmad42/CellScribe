import { Skeleton } from "@/components/ui/skeleton";

import { ProfileCard } from "./profile-card";

const FIELDS = ["name", "email", "language"] as const;

export function ProfileSkeleton({ heading }: { heading: string }) {
  return (
    <ProfileCard title={heading} busy>
      {FIELDS.map((field) => (
        <div key={field} className="flex flex-col gap-field">
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-control w-full rounded-sm" />
        </div>
      ))}
      <Skeleton className="h-control w-1/4 rounded-md max-tablet:w-full" />
    </ProfileCard>
  );
}
// J1's Details card while /v1/me loads (J1 §8): its heading at once, and 40-high field blocks under 12-high labels.
