import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  showText = true,
  inverted = false,
}: {
  className?: string;
  showText?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn(
          "shrink-0",
          inverted ? "text-white" : "text-[#111315] dark:text-white"
        )}
      >
        <path
          d="M5 6H20.5C25.8 6 29.5 9.2 29.5 14C29.5 17.7 27.2 20.5 23.4 21.5L30.5 30H23.2L17 22.1H11.8V30H5V6ZM11.8 11.4V17H19.4C21.5 17 22.9 15.8 22.9 14.2C22.9 12.5 21.5 11.4 19.4 11.4H11.8Z"
          fill="currentColor"
        />
        <path d="M23.5 6H31L26.5 13.5H19L23.5 6Z" fill="#B8F227" />
        <path d="M21 22.5H27.8L31.5 30H24.7L21 22.5Z" fill="#8CD211" />
      </svg>
      {showText && (
        <span
          className={cn(
            "text-[17px] font-extrabold tracking-[-0.03em]",
            inverted ? "text-white" : "text-[#111315] dark:text-white"
          )}
        >
          Repwise
        </span>
      )}
    </span>
  );
}
