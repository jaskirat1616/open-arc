export function Mark({ letter, tint }: { letter: string; tint?: string }) {
  return (
    <span
      className="grid size-5 shrink-0 place-items-center rounded-md text-[10px] font-semibold text-[#1a140e]"
      style={{ background: tint ?? "#e0a36a" }}
      aria-hidden
    >
      {letter.slice(0, 1).toUpperCase()}
    </span>
  );
}
