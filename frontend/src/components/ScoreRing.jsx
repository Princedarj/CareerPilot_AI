import { Box, Typography, useTheme } from "@mui/material";

function ScoreRing({ score = 0, size = 128, strokeWidth = 10, label = "ATS Score" }) {
  const theme = useTheme();
  const clamped = Math.min(100, Math.max(0, Number(score) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const color =
    clamped >= 80
      ? theme.palette.success.main
      : clamped >= 55
      ? theme.palette.warning.main
      : theme.palette.error.main;

  return (
    <Box
      sx={{
        position: "relative",
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={
            theme.palette.mode === "dark"
              ? "rgba(148, 163, 184, 0.16)"
              : "rgba(15, 23, 42, 0.08)"
          }
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.7s ease" }}
        />
      </svg>

      <Box
        sx={{
          position: "absolute",
          textAlign: "center",
        }}
      >
        <Typography
          className="mono-num"
          sx={{
            fontSize: size >= 120 ? "1.85rem" : "1.35rem",
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          {clamped}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontWeight: 600, fontSize: "0.7rem", display: "block", mt: 0.4 }}
        >
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

export default ScoreRing;
