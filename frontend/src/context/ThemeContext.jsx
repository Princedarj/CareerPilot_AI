import { useMemo, useState } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { buildAppTheme } from "../theme/theme";
import { ThemeModeContext } from "./themeMode";

export function ThemeModeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    return localStorage.getItem("careerpilot_theme") || "light";
  });

  const toggleMode = () => {
    setMode((prev) => {
      const next = prev === "light" ? "dark" : "light";
      localStorage.setItem("careerpilot_theme", next);
      return next;
    });
  };

  const theme = useMemo(() => buildAppTheme(mode), [mode]);

  return (
    <ThemeModeContext.Provider value={{ mode, toggleMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}
