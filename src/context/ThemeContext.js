"use client";

import { createContext, useContext, useState, useEffect } from "react";

const ThemeCtx = createContext({ night: false, setNight: () => {} });

export function ThemeProvider({ children }) {
  const [night, setNight] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", night);
  }, [night]);

  return (
    <ThemeCtx.Provider value={{ night, setNight }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export const useTheme = () => useContext(ThemeCtx);
