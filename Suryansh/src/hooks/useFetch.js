import { useState, useEffect, useCallback } from "react";

// Reusable hook for calling any async service function.
// Returns { data, loading, error, refetch } and prevents state updates after unmount.
export function useFetch(fetcherFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  // Calling refetch() bumps reloadCount so the effect runs again.
  const refetch = useCallback(() => {
    setReloadCount((prev) => prev + 1);
  }, []);

  useEffect(() => {
    // Flag used to ignore results if the component unmounts mid-request.
    let isCancelled = false;

    async function runFetch() {
      setLoading(true);
      setError("");

      try {
        const result = await fetcherFn();
        if (!isCancelled) {
          setData(result);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err?.message || "Something went wrong, please try again");
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    runFetch();

    // Cleanup runs on unmount or before the next effect execution.
    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadCount]);

  return { data, loading, error, refetch };
}
