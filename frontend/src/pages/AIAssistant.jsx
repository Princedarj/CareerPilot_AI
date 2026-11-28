import { useRef, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControlLabel,
  Grid,
  IconButton,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import {
  AutoAwesomeRounded,
  ContentCopyRounded,
  SendRounded,
  SmartToyOutlined,
} from "@mui/icons-material";
import api from "../services/api";

let msgSeq = 0;
function nextMsgId(prefix) {
  msgSeq += 1;
  return `${prefix}-${msgSeq}`;
}

const PROMPT_STARTERS = [
  "Review my saved resume weaknesses and suggest top 3 fixes",
  "Give me mock technical interview questions for a MERN developer",
  "Create a focused 7-day job application & follow-up plan",
  "How should I negotiate a fresher or junior developer salary?",
];

function FormattedMessage({ text }) {
  const lines = String(text || "").split("\n");
  return (
    <Stack spacing={0.6}>
      {lines.map((line, i) => {
        if (!line.trim()) return <Box key={i} sx={{ height: 4 }} />;
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return (
          <Typography key={i} variant="body2" sx={{ lineHeight: 1.65 }}>
            {parts.map((part, idx) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <Box component="strong" key={idx} sx={{ fontWeight: 700 }}>
                  {part.slice(2, -2)}
                </Box>
              ) : (
                part
              )
            )}
          </Typography>
        );
      })}
    </Stack>
  );
}

function AIAssistant() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const bottomRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "ai",
      provider: "copilot",
      text: "Hello! I'm **CareerPilot Copilot**. When workspace context is enabled, I automatically read your saved resume score, tracked applications, and upcoming interviews to tailor my advice.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [useContext, setUseContext] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  const sendMessage = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    const userMsg = {
      id: nextMsgId("u"),
      sender: "user",
      text: content,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

    try {
      const res = await api.post("/ai/chat", {
        message: content,
        history: nextHistory.slice(-8),
        useWorkspaceContext: useContext,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("a"),
          sender: "ai",
          provider: res.data?.provider || "built-in",
          text: res.data?.reply || "I'm ready to help with your career goals.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("e"),
          sender: "ai",
          text: "Could not reach the CareerPilot AI server. Please make sure the backend is running.",
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
    }
  };

  const handleCopy = (id, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            CareerPilot AI Copilot
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Personalized resume coaching, mock interview prep, and career strategy.
          </Typography>
        </Box>

        <FormControlLabel
          control={
            <Switch checked={useContext} onChange={(e) => setUseContext(e.target.checked)} />
          }
          label="Sync with my Resume & Jobs"
        />
      </Stack>

      <Grid container spacing={2.5}>
        {/* Prompt Starters Sidebar */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <AutoAwesomeRounded color="primary" fontSize="small" />
                <Typography variant="h6" sx={{ fontSize: "1rem" }}>
                  Quick Prompts
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Click any prompt below to start a tailored coaching session.
              </Typography>

              <Stack spacing={1.2}>
                {PROMPT_STARTERS.map((prompt) => (
                  <Button
                    key={prompt}
                    variant="outlined"
                    onClick={() => sendMessage(prompt)}
                    disabled={sending}
                    sx={{
                      justifyContent: "flex-start",
                      textAlign: "left",
                      py: 1.2,
                      px: 1.6,
                      fontWeight: 500,
                      borderColor: "divider",
                      color: "text.primary",
                    }}
                  >
                    {prompt}
                  </Button>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Chat Panel */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card
            sx={{
              height: { xs: "70vh", md: "calc(100vh - 220px)" },
              minHeight: 460,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Message Stream */}
            <Box sx={{ flex: 1, overflowY: "auto", p: { xs: 2, sm: 3 } }}>
              <Stack spacing={2.2}>
                {messages.map((msg) => {
                  const isUser = msg.sender === "user";
                  return (
                    <Stack
                      key={msg.id}
                      direction="row"
                      spacing={1.5}
                      justifyContent={isUser ? "flex-end" : "flex-start"}
                      alignItems="flex-start"
                    >
                      {!isUser && (
                        <Avatar
                          sx={{
                            width: 34,
                            height: 34,
                            bgcolor: "primary.main",
                          }}
                        >
                          <SmartToyOutlined fontSize="small" />
                        </Avatar>
                      )}

                      <Box
                        sx={{
                          maxWidth: "82%",
                          p: 2,
                          borderRadius: 3,
                          bgcolor: isUser
                            ? "primary.main"
                            : isDark
                            ? "rgba(255,255,255,0.04)"
                            : "#F1F5F9",
                          color: isUser ? "#FFFFFF" : "text.primary",
                          border: isUser ? 0 : 1,
                          borderColor: "divider",
                        }}
                      >
                        {isUser ? (
                          <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                            {msg.text}
                          </Typography>
                        ) : (
                          <>
                            <FormattedMessage text={msg.text} />
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              sx={{ mt: 1.2 }}
                            >
                              {msg.provider && (
                                <Chip
                                  label={
                                    msg.provider === "built-in"
                                      ? "Workspace Engine"
                                      : msg.provider.toUpperCase()
                                  }
                                  size="small"
                                  variant="outlined"
                                  sx={{ height: 20, fontSize: "0.68rem" }}
                                />
                              )}
                              <Tooltip title={copiedId === msg.id ? "Copied!" : "Copy"}>
                                <IconButton
                                  size="small"
                                  onClick={() => handleCopy(msg.id, msg.text)}
                                >
                                  <ContentCopyRounded sx={{ fontSize: 15 }} />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </>
                        )}
                      </Box>
                    </Stack>
                  );
                })}

                {sending && (
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main" }}>
                      <SmartToyOutlined fontSize="small" />
                    </Avatar>
                    <CircularProgress size={20} />
                  </Stack>
                )}
                <div ref={bottomRef} />
              </Stack>
            </Box>

            {/* Input Footer */}
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              sx={{
                p: 2,
                borderTop: 1,
                borderColor: "divider",
                display: "flex",
                gap: 1.2,
              }}
            >
              <TextField
                fullWidth
                size="small"
                placeholder="Ask about your resume, interview prep, or target roles..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={sending || !input.trim()}
                endIcon={<SendRounded />}
              >
                Send
              </Button>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default AIAssistant;
