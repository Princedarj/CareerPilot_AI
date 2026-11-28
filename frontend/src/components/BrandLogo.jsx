import { Box, Typography } from "@mui/material";

function BrandLogo({ size = 36, showSubtitle = false, onClick }) {
  return (
    <Box
      onClick={onClick}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1.4,
        cursor: onClick ? "pointer" : "default",
        userSelect: "none",
      }}
    >
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: "11px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #4F46E5 0%, #06B6D4 100%)",
          boxShadow: "0 8px 18px -4px rgba(79, 70, 229, 0.45)",
          flexShrink: 0,
        }}
      >
        <svg
          width={Math.round(size * 0.56)}
          height={Math.round(size * 0.56)}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2L14.8 8.6L21.5 9.3L16.5 13.8L18 20.5L12 17L6 20.5L7.5 13.8L2.5 9.3L9.2 8.6L12 2Z"
            fill="white"
            fillOpacity="0.95"
          />
        </svg>
      </Box>

      <Box>
        <Typography
          sx={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontWeight: 800,
            fontSize: size >= 38 ? "1.2rem" : "1.05rem",
            letterSpacing: "-0.03em",
            lineHeight: 1.15,
          }}
        >
          CareerPilot{" "}
          <Box component="span" sx={{ color: "primary.main" }}>
            AI
          </Box>
        </Typography>

        {showSubtitle && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", fontSize: "0.7rem", fontWeight: 500 }}
          >
            Career Intelligence OS
          </Typography>
        )}
      </Box>
    </Box>
  );
}

export default BrandLogo;
