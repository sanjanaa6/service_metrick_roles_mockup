import type { ReactNode } from "react";
import type { ProductScreenKey } from "./capability-contract";
import { useCapabilityAccess } from "./capability-context";

type CapabilityRouteProps = {
  screen: ProductScreenKey;
  forceEnforcement?: boolean;
  children: ReactNode;
};

export const CapabilityRoute = ({
  screen,
  forceEnforcement = false,
  children,
}: CapabilityRouteProps) => {
  const { getAccess, refresh } = useCapabilityAccess();
  const access = getAccess(screen, { forceEnforcement });

  if (access.status === "allowed") return children;

  if (access.status === "loading") {
    return (
      <main className="flex min-h-[16rem] items-center justify-center p-6" role="status">
        <p className="text-sm text-muted-foreground">Checking your access…</p>
      </main>
    );
  }

  if (access.status === "denied") {
    return (
      <main className="flex min-h-[16rem] items-center justify-center p-6">
        <section
          aria-labelledby="access-denied-title"
          className="max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-sm"
          role="alert"
        >
          <h1 className="text-lg font-semibold" id="access-denied-title">
            Access denied
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You do not have permission to view this screen.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-[16rem] items-center justify-center p-6">
      <section
        aria-labelledby="access-check-title"
        className="max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-sm"
        role="alert"
      >
        <h1 className="text-lg font-semibold" id="access-check-title">
          Access could not be verified
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your permissions could not be loaded. Please try again.
        </p>
        <button
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          onClick={() => void refresh()}
          type="button"
        >
          Retry
        </button>
      </section>
    </main>
  );
};
