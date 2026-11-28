import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import api from "../services/api";
import ScoreRing from "../components/ScoreRing";

const STAGE_LIST = [
  { key: "Saved", color: "#64748B" },
  { key: "Applied", color: "#4F46E5" },
  { key: "Interview", color: "#F59E0B" },
  { key: "Offer", color: "#10B981" },
  { key: "Rejected", color: "#EF4444" },
];

function Analytics() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [jobs, setJobs] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [resume, setResume] = useState(null);

  useEffect(() => {
    const loadAll = async () => {
      const [jRes, iRes, rRes] = await Promise.allSettled([
        api.get("/jobs"),
        api.get("/interviews"),
        api.get("/resume/current"),
      ]);
      if (jRes.status === "fulfilled") {
        setJobs(Array.isArray(jRes.value.data) ? jRes.value.data : jRes.value.data?.jobs || []);
      }
      if (iRes.status === "fulfilled") {
        setInterviews(
          Array.isArray(iRes.value.data) ? iRes.value.data : iRes.value.data?.interviews || []
        );
      }
      if (rRes.status === "fulfilled") {
        setResume(rRes.value.data?.resume || null);
      }
    };
    loadAll();
  }, []);

  const stats = useMemo(() => {
    const total = jobs.length;
    const byStage = STAGE_LIST.map((s) => ({
      ...s,
      count: jobs.filter((j) => j.status === s.key).length,
    }));
    const maxCount = Math.max(1, ...byStage.map((s) => s.count));

    const reachedInterview = jobs.filter((j) =>
      ["Interview", "Offer"].includes(j.status)
    ).length;
    const offers = jobs.filter((j) => j.status === "Offer").length;

    const interviewRate = total > 0 ? Math.round((reachedInterview / total) * 100) : 0;
    const offerRate = total > 0 ? Math.round((offers / total) * 100) : 0;

    return { total, byStage, maxCount, interviewRate, offerRate };
  }, [jobs]);

  return (
    <Box>
      <Box sx={{ mb: 3.5 }}>
        <Typography variant="h4" sx={{ mb: 0.5 }}>
          Career Analytics
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Track conversion performance, stage velocity, and resume readiness over time.
        </Typography>
      </Box>

      {/* Top Conversion Summary */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {[
          { label: "Total Applications", value: stats.total, note: "All tracked opportunities" },
          { label: "Interview Rate", value: `${stats.interviewRate}%`, note: "Applied → Interview/Offer" },
          { label: "Offer Rate", value: `${stats.offerRate}%`, note: "Offers per application" },
          { label: "Total Interviews", value: interviews.length, note: "Across all formats" },
        ].map((item) => (
          <Grid key={item.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card>
              <CardContent sx={{ p: 2.8 }}>
                <Typography variant="body2" color="text.secondary" fontWeight={600}>
                  {item.label}
                </Typography>
                <Typography className="mono-num" variant="h4" sx={{ my: 0.8 }}>
                  {item.value}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.note}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        {/* Custom SVG Bar Chart */}
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 0.5 }}>
                Pipeline Stage Distribution
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 3 }}>
                Volume of opportunities across each stage
              </Typography>

              <Stack spacing={2.2}>
                {stats.byStage.map((stage) => {
                  const barPct = Math.round((stage.count / stats.maxCount) * 100);
                  return (
                    <Box key={stage.key}>
                      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.7 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              bgcolor: stage.color,
                            }}
                          />
                          <Typography variant="body2" fontWeight={600}>
                            {stage.key}
                          </Typography>
                        </Stack>
                        <Typography className="mono-num" variant="body2" fontWeight={700}>
                          {stage.count}
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={barPct}
                        sx={{
                          height: 12,
                          borderRadius: 999,
                          bgcolor: isDark
                            ? "rgba(148, 163, 184, 0.12)"
                            : "rgba(15, 23, 42, 0.06)",
                          "& .MuiLinearProgress-bar": {
                            bgcolor: stage.color,
                            borderRadius: 999,
                          },
                        }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Resume Skill Readiness */}
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Resume Readiness Breakdown
              </Typography>

              {resume ? (
                <Stack spacing={2.5}>
                  <Stack direction="row" spacing={2.5} alignItems="center">
                    <ScoreRing score={resume.score || 0} size={115} strokeWidth={9} />
                    <Box>
                      <Typography variant="subtitle1" fontWeight={700}>
                        ATS: {resume.atsCompatibility || "Unknown"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {(resume.skills || []).length} technical skills identified
                      </Typography>
                      {typeof resume.jdMatchScore === "number" && (
                        <Typography variant="body2" color="primary.main" fontWeight={600}>
                          Last JD Match: {resume.jdMatchScore}%
                        </Typography>
                      )}
                    </Box>
                  </Stack>

                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                      Verified Skills in Resume
                    </Typography>
                    <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap>
                      {(resume.skills || []).slice(0, 14).map((s) => (
                        <Chip key={s} label={s} size="small" color="primary" variant="outlined" />
                      ))}
                    </Stack>
                  </Box>
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Upload and analyze your resume in Resume Studio to populate skill readiness analytics.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default Analytics;
