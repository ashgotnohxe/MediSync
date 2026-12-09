import { useState, useEffect } from "react";

// Delays updating the returned value until the user stops typing for `delay` ms.
// Prevents firing an API request on every single keystroke.
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Clear the previous timer if `value` changes before `delay` finishes.
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
