import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-2 h-4 w-56" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-24 w-full max-w-lg" />
        <Skeleton className="h-24 w-full max-w-lg" />
        <Skeleton className="h-32 w-full max-w-lg" />
      </div>
    </div>
  );
}
