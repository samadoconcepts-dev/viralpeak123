import { useState, useEffect } from "react";

const THEME_TRANSITION_MS = 300;
let themeTransitionTimeout: number | undefined;

export function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("theme");
      if (stored) return stored === "dark";
      // Default to dark mode
      return true;
    }
    return true;
  });

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [dark]);

  const toggle = () => {
    const root = document.documentElement;
    root.classList.add("theme-transition");
    setDark((current) => !current);
    if (themeTransitionTimeout !== undefined) window.clearTimeout(themeTransitionTimeout);
    themeTransitionTimeout = window.setTimeout(() => {
      root.classList.remove("theme-transition");
      themeTransitionTimeout = undefined;
    }, THEME_TRANSITION_MS);
  };

  return { dark, toggle };
}
