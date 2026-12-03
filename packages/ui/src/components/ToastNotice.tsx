import { useEffect, useRef } from "react";
import { Notice } from "./Notice";
import "./ToastNotice.css";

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
    <div className="toast-viewport">
      <div className="toast-viewport__item">
        <Notice tone="success">{message}</Notice>
      </div>
    </div>
  );
}
