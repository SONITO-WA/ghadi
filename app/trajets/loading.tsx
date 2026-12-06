import { ListSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div className="container-g grid gap-6 pb-24 pt-4">
      <div className="skeleton h-[4.25rem] w-full rounded-[1.6rem]" />
      <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
        <div className="skeleton hidden h-96 lg:block" />
        <ListSkeleton rows={4} />
      </div>
    </div>
  );
}
