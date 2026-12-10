import { createTheme } from "@mui/material/styles";

export function buildAppTheme(mode = "light") {
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? "#6366F1" : "#4F46E5",
        light: "#818CF8",
        dark: "#4338CA",
      },
      secondary: {
        main: "#06B6D4",
        light: "#22D3EE",
        dark: "#0891B2",
      },
      success: {
        main: "#10B981",
      },
      warning: {
        main: "#F59E0B",
      },
      error: {
        main: "#EF4444",
      },
      background: {
        default: isDark ? "#090D16" : "#F8FAFC",
        paper: isDark ? "#111827" : "#FFFFFF",
      },
      divider: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)",
      text: {
        primary: isDark ? "#F8FAFC" : "#0F172A",
        secondary: isDark ? "#94A3B8" : "#64748B",
      },
    },
    typography: {
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      h1: {
        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
        fontWeight: 800,
        letterSpacing: "-0.03em",
      },
      h2: {
        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
        fontWeight: 800,
        letterSpacing: "-0.025em",
      },
      h3: {
        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
        fontWeight: 700,
        letterSpacing: "-0.02em",
      },
      h4: {
        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
        fontWeight: 700,
        letterSpacing: "-0.02em",
      },
      h5: {
        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
        fontWeight: 700,
        letterSpacing: "-0.015em",
      },
      h6: {
        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
        fontWeight: 700,
      },
      button: {
        textTransform: "none",
        fontWeight: 600,
        letterSpacing: "-0.01em",
      },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 10,
            padding: "9px 18px",
            whiteSpace: "nowrap",
            flexShrink: 0,
            transition: "all 0.18s ease",
          },
          containedPrimary: {
            background: isDark
              ? "linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)"
              : "linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)",
            "&:hover": {
              boxShadow: "0 8px 20px -4px rgba(79, 70, 229, 0.4)",
              transform: "translateY(-1px)",
            },
          },
        },
      },
      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: isDark
              ? "1px solid rgba(148, 163, 184, 0.14)"
              : "1px solid rgba(15, 23, 42, 0.08)",
            backgroundImage: "none",
          },
        },
      },
      MuiPaper: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            borderRadius: 8,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 18,
            border: isDark
              ? "1px solid rgba(148, 163, 184, 0.18)"
              : "1px solid rgba(15, 23, 42, 0.08)",
          },
        },
      },
    },
  });
}
