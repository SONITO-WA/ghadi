export default function Loading() {
  return (
    <div className="container-g grid gap-8 pb-24 pt-10 lg:grid-cols-[1fr_26rem]" aria-busy="true">
      <div className="grid content-start gap-4">
        <div className="skeleton h-14 w-3/4" />
        <div className="skeleton h-44 w-full" />
        <div className="skeleton h-60 w-full" />
      </div>
      <div className="skeleton h-[32rem] w-full" />
    </div>
  );
}
