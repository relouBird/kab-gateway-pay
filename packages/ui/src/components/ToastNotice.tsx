import { useEffect, useRef } from "react";
import { Notice } from "./Notice";

const viewportClass =
  "pointer-events-none fixed top-[max(16px,env(safe-area-inset-top))] end-4 z-50 grid w-[min(420px,calc(100vw-32px))] gap-3 max-[480px]:start-3 max-[480px]:end-3 max-[480px]:w-auto";

const itemClass =
  "pointer-events-auto relative overflow-hidden rounded-lg border border-line bg-[linear-gradient(90deg,color-mix(in_srgb,var(--kg-status-confirmed-bg)_75%,var(--surface)),var(--surface)_65%)] shadow-[inset_0_1px_0_rgb(255_255_255/35%),0_18px_44px_rgb(20_26_23/18%),0_2px_6px_rgb(20_26_23/8%)] animate-toast-enter motion-reduce:animate-none forced-colors:border-[CanvasText] before:absolute before:inset-y-0 before:start-0 before:w-1 before:content-[''] before:bg-status-confirmed-fg forced-colors:before:bg-[CanvasText] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:content-[''] after:animate-toast-progress after:bg-status-confirmed-fg after:opacity-45 rtl:after:origin-right motion-reduce:after:hidden forced-colors:after:hidden [&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent [&>div]:pt-4 [&>div]:pe-5 [&>div]:pb-[19px] [&>div]:ps-6 [&>div]:leading-[1.45] [&>div]:font-medium";

export function ToastNotice({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => dismissRef.current(), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  return (
    <div className={viewportClass}>
      <div className={itemClass}>
        <Notice tone="success">{message}</Notice>
      </div>
    </div>
  );
}
