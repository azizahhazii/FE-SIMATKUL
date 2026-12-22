import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type AlertStatus = "success" | "error" | "warning" | "default";

export interface ShowAlertOptions {
  status?: AlertStatus;
  title: string;
  description?: string;
  durationMs?: number;
}

interface AlertEntry extends ShowAlertOptions {
  id: number;
  status: AlertStatus;
}

interface AlertContextValue {
  showAlert: (options: ShowAlertOptions) => void;
  dismissAlert: (id: number) => void;
}

const AlertContext = createContext<AlertContextValue | null>(null);

const STATUS_STYLES: Record<
  AlertStatus,
  {
    border: string;
    badge: string;
    title: string;
  }
> = {
  success: {
    border: "border-primary-300/60 border-l-primary-500",
    badge: "bg-primary-400/12 text-primary-500",
    title: "text-primary-500",
  },
  default: {
    border: "border-primary-300/60 border-l-primary-500",
    badge: "bg-primary-400/12 text-primary-500",
    title: "text-primary-500",
  },
  warning: {
    border: "border-secondary-300/70 border-l-secondary-400",
    badge: "bg-secondary-400/12 text-secondary-400",
    title: "text-secondary-500",
  },
  error: {
    border: "border-red-100/50 border-l-red-100",
    badge: "bg-red-100/12 text-red-200",
    title: "text-red-200",
  },
};

function StatusIcon({ status }: { status: AlertStatus }) {
  if (status === "error") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
        aria-hidden="true"
      >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    );
  }

  if (status === "warning") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
        aria-hidden="true"
      >
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function AlertProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = useState<AlertEntry[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismissAlert = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }

    setAlerts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showAlert = useCallback(
    ({ status = "success", title, description, durationMs = 3200 }: ShowAlertOptions) => {
      const id = nextIdRef.current++;

      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current.clear();

      setAlerts([{ id, status, title, description }]);

      if (durationMs > 0) {
        const timer = window.setTimeout(() => {
          dismissAlert(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    [dismissAlert],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <AlertContext.Provider value={{ showAlert, dismissAlert }}>
      {children}

      {alerts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100vw-2rem)] max-w-[380px] flex-col gap-2.5 sm:right-6 sm:top-6"
        >
          {alerts.map((item) => {
            const style = STATUS_STYLES[item.status];
            return (
              <div
                key={item.id}
                role="status"
                className={`pointer-events-auto flex items-start gap-3 rounded-3 border border-l-4 bg-white/95 px-4 py-3 shadow-e2 backdrop-blur-sm transition-all ${style.border}`}
              >
                <span
                  className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-2 ${style.badge}`}
                >
                  <StatusIcon status={item.status} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className={`text-b3 font-bold leading-snug ${style.title}`}>
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="mt-0.5 text-b4 leading-snug text-neutral-800">
                      {item.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismissAlert(item.id)}
                  aria-label="Tutup notifikasi"
                  className="-mr-1 -mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-1 text-neutral-700 transition hover:bg-neutral-300 hover:text-neutral-1000"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error("useAlert harus digunakan di dalam AlertProvider.");
  }
  return context;
}
