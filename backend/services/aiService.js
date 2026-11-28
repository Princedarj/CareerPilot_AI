const { GoogleGenAI } = require("@google/genai");
const OpenAI = require("openai");

const SKILL_DICTIONARY = [
  { key: "javascript", label: "JavaScript" },
  { key: "typescript", label: "TypeScript" },
  { key: "python", label: "Python" },
  { key: "java", label: "Java" },
  { key: "c++", label: "C++" },
  { key: "c#", label: "C#" },
  { key: "php", label: "PHP" },
  { key: "go", label: "Go" },
  { key: "rust", label: "Rust" },
  { key: "kotlin", label: "Kotlin" },
  { key: "swift", label: "Swift" },
  { key: "react", label: "React" },
  { key: "next.js", label: "Next.js" },
  { key: "nextjs", label: "Next.js" },
  { key: "angular", label: "Angular" },
  { key: "vue", label: "Vue.js" },
  { key: "html", label: "HTML5" },
  { key: "css", label: "CSS3" },
  { key: "tailwind", label: "Tailwind CSS" },
  { key: "bootstrap", label: "Bootstrap" },
  { key: "material ui", label: "Material UI" },
  { key: "mui", label: "Material UI" },
  { key: "redux", label: "Redux" },
  { key: "node.js", label: "Node.js" },
  { key: "nodejs", label: "Node.js" },
  { key: "express", label: "Express.js" },
  { key: "django", label: "Django" },
  { key: "flask", label: "Flask" },
  { key: "spring boot", label: "Spring Boot" },
  { key: "spring", label: "Spring" },
  { key: "laravel", label: "Laravel" },
  { key: "graphql", label: "GraphQL" },
  { key: "rest api", label: "REST API" },
  { key: "restful api", label: "REST API" },
  { key: "mongodb", label: "MongoDB" },
  { key: "mongoose", label: "Mongoose" },
  { key: "mysql", label: "MySQL" },
  { key: "postgresql", label: "PostgreSQL" },
  { key: "postgres", label: "PostgreSQL" },
  { key: "sqlite", label: "SQLite" },
  { key: "redis", label: "Redis" },
  { key: "firebase", label: "Firebase" },
  { key: "git", label: "Git" },
  { key: "github", label: "GitHub" },
  { key: "docker", label: "Docker" },
  { key: "kubernetes", label: "Kubernetes" },
  { key: "aws", label: "AWS" },
  { key: "azure", label: "Azure" },
  { key: "google cloud", label: "Google Cloud" },
  { key: "gcp", label: "Google Cloud" },
  { key: "ci/cd", label: "CI/CD" },
  { key: "postman", label: "Postman" },
  { key: "jest", label: "Jest" },
  { key: "cypress", label: "Cypress" },
  { key: "figma", label: "Figma" },
  { key: "machine learning", label: "Machine Learning" },
  { key: "deep learning", label: "Deep Learning" },
  { key: "tensorflow", label: "TensorFlow" },
  { key: "pytorch", label: "PyTorch" },
  { key: "data analysis", label: "Data Analysis" },
  { key: "sql", label: "SQL" },
  { key: "agile", label: "Agile" },
  { key: "scrum", label: "Scrum" },
];

const ACTION_VERBS = [
  "developed",
  "created",
  "built",
  "designed",
  "implemented",
  "architected",
  "engineered",
  "managed",
  "improved",
  "optimized",
  "led",
  "analyzed",
  "tested",
  "deployed",
  "integrated",
  "automated",
  "reduced",
  "increased",
  "launched",
  "delivered",
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textContainsSkill(lowerText, skillKey) {
  if (skillKey === "c++" || skillKey === "c#") {
    return lowerText.includes(skillKey);
  }
  const regex = new RegExp(`(^|[^a-z0-9])${escapeRegExp(skillKey)}([^a-z0-9]|$)`, "i");
  return regex.test(lowerText);
}

function extractSkillsFromText(text) {
  const lower = (text || "").toLowerCase();
  const detected = [];
  for (const item of SKILL_DICTIONARY) {
    if (textContainsSkill(lower, item.key) && !detected.includes(item.label)) {
      detected.push(item.label);
    }
  }
  return detected;
}

function extractImportantKeywordsFromJD(jobDescription) {
  const skills = extractSkillsFromText(jobDescription);
  const stopWords = new Set([
    "about", "above", "after", "again", "against", "all", "also", "among", "and",
    "any", "are", "around", "because", "been", "before", "being", "below",
    "between", "both", "but", "can", "company", "could", "day", "description",
    "each", "either", "every", "experience", "for", "from", "good", "great",
    "have", "having", "here", "high", "including", "into", "job", "just",
    "knowledge", "like", "looking", "make", "more", "most", "must", "need",
    "new", "not", "now", "only", "other", "our", "out", "over", "position",
    "preferred", "requirements", "responsibilities", "role", "should", "skills",
    "some", "strong", "such", "team", "than", "that", "the", "their", "them",
    "then", "there", "these", "they", "this", "those", "through", "time",
    "under", "using", "very", "want", "well", "were", "what", "when", "where",
    "which", "while", "who", "will", "with", "within", "work", "working",
    "would", "year", "years", "you", "your", "ability", "candidate", "equal",
    "opportunity", "employer", "build", "building", "develop", "developing",
  ]);

  const tokens = (jobDescription || "")
    .toLowerCase()
    .replace(/[^a-z0-9+.#/\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w) && !/^\d+$/.test(w));

  const counts = new Map();
  for (const t of tokens) {
    counts.set(t, (counts.get(t) || 0) + 1);
  }

  const topWords = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word]) => word);

  const combined = [...skills];
  for (const word of topWords) {
    const exists = combined.some((k) => k.toLowerCase() === word.toLowerCase());
    if (!exists) {
      combined.push(word);
    }
  }
  return combined.slice(0, 18);
}

function runDeterministicResumeAnalysis(resumeText, jobDescription = "", targetRole = "") {
  const text = (resumeText || "").trim();
  const lowerText = text.toLowerCase();

  const containsAny = (keywords) =>
    keywords.some((kw) => lowerText.includes(kw.toLowerCase()));

  const skills = extractSkillsFromText(text);

  const sections = {
    summary: containsAny(["summary", "professional summary", "profile", "objective", "about me"]),
    experience: containsAny(["experience", "work experience", "internship", "employment"]),
    education: containsAny(["education", "university", "college", "bachelor", "master", "degree", "bca", "mca", "b.tech"]),
    projects: containsAny(["projects", "personal projects", "academic projects", "key projects"]),
    skills: containsAny(["skills", "technical skills", "core competencies", "technologies", "tech stack"]),
    certifications: containsAny(["certification", "certifications", "certificate", "licensed"]),
  };

  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s().-]{8,}\d)/.test(text);
  const hasLinkedIn = lowerText.includes("linkedin");
  const hasGitHub = lowerText.includes("github") || lowerText.includes("portfolio");
  const hasNumbers = /\b\d+(\.\d+)?\s*(%|x|\+|users|projects|clients|months|years|ms|k|m)\b/i.test(text);
  const actionVerbCount = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, "i").test(lowerText)
  ).length;
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  let score = 0;
  if (hasEmail) score += 8;
  if (hasPhone) score += 7;
  if (sections.summary) score += 9;
  if (sections.skills) score += 10;
  if (sections.education) score += 10;
  if (sections.experience) score += 14;
  if (sections.projects) score += 12;
  if (sections.certifications) score += 5;
  if (skills.length >= 3) score += 5;
  if (skills.length >= 6) score += 5;
  if (actionVerbCount >= 3) score += 4;
  if (actionVerbCount >= 6) score += 4;
  if (hasNumbers) score += 5;
  if (hasLinkedIn) score += 1;
  if (hasGitHub) score += 1;
  score = Math.min(Math.max(score, 22), 100);

  let atsRaw = 0;
  if (sections.summary) atsRaw += 15;
  if (sections.skills) atsRaw += 20;
  if (sections.education) atsRaw += 15;
  if (sections.experience) atsRaw += 20;
  if (sections.projects) atsRaw += 15;
  if (skills.length >= 5) atsRaw += 10;
  if (hasEmail && hasPhone) atsRaw += 5;
  const atsCompatibility = atsRaw >= 75 ? "High" : atsRaw >= 50 ? "Medium" : "Low";

  const strengths = [];
  if (skills.length >= 6) strengths.push(`Strong technical coverage across ${skills.length} detected skills.`);
  else if (skills.length >= 3) strengths.push(`Relevant technical baseline with ${skills.length} recognized skills.`);
  if (sections.projects) strengths.push("Dedicated project section highlights hands-on implementation.");
  if (sections.experience) strengths.push("Experience / internship section provides practical career context.");
  if (sections.education) strengths.push("Academic background and qualifications are clearly structured.");
  if (hasNumbers) strengths.push("Includes measurable numbers or performance indicators.");
  if (actionVerbCount >= 4) strengths.push("Uses strong action verbs to describe technical contributions.");
  if (hasLinkedIn || hasGitHub) strengths.push("Includes professional profile links (GitHub / LinkedIn / Portfolio).");
  if (strengths.length === 0) strengths.push("Resume content is readable and parseable by standard text extractors.");

  const weaknesses = [];
  if (!sections.summary) weaknesses.push("Missing a concise professional summary tailored to your target role.");
  if (!sections.experience) weaknesses.push("Work or internship experience section is missing or unclear.");
  if (!sections.projects) weaknesses.push("Projects section is missing or lacks clear structure.");
  if (skills.length < 5) weaknesses.push("Few ATS-recognizable technical skills detected.");
  if (!hasNumbers) weaknesses.push("Lacks quantified impact metrics (e.g., %, latency reduction, user scale).");
  if (!hasLinkedIn || !hasGitHub) weaknesses.push("Missing LinkedIn or GitHub links for recruiter verification.");
  if (wordCount < 160) weaknesses.push("Resume text appears brief; consider expanding bullet points with outcomes.");
  if (weaknesses.length === 0) weaknesses.push("Consider customizing top keywords to match each specific job posting.");

  const suggestions = [];
  if (!sections.summary) suggestions.push("Add a 2–3 line Professional Summary at the top highlighting your target stack and strengths.");
  if (!hasNumbers) suggestions.push("Quantify 3+ bullet points with metrics (e.g., 'Reduced API response time by 35%').");
  if (actionVerbCount < 4) suggestions.push("Start experience and project bullets with strong action verbs (Engineered, Architected, Automated).");
  if (!sections.projects) suggestions.push("Add 2–3 key projects detailing the problem, tech stack, and measurable outcome.");
  if (!hasGitHub) suggestions.push("Include clickable GitHub and live demo links for technical projects.");
  if (!hasLinkedIn) suggestions.push("Add your LinkedIn profile URL in the contact header.");
  suggestions.push("Mirror exact phrasing from target job descriptions in your skills and project bullets.");

  let summary = "";
  if (score >= 82) {
    summary = "Well-structured, ATS-friendly resume with strong technical coverage and clear section hierarchy. Tailoring keywords per application will maximize callback rates.";
  } else if (score >= 60) {
    summary = "Solid foundational resume with recognizable skills and sections. Adding quantified achievements and tightening keyword alignment will significantly boost ATS ranking.";
  } else {
    summary = "Your resume contains core details, but key ATS sections, measurable results, and structured technical keywords need reinforcement before applying widely.";
  }

  // Job Description matching if provided
  let jdMatchScore = null;
  let matchedKeywords = [];
  let missingKeywords = [];
  let jdRecommendations = [];

  if (jobDescription && jobDescription.trim().length > 20) {
    const jdKeywords = extractImportantKeywordsFromJD(jobDescription);
    const resumeSkillsLower = new Set(skills.map((s) => s.toLowerCase()));

    for (const kw of jdKeywords) {
      const kwLower = kw.toLowerCase();
      if (resumeSkillsLower.has(kwLower) || textContainsSkill(lowerText, kwLower)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    const total = matchedKeywords.length + missingKeywords.length;
    jdMatchScore = total > 0 ? Math.round((matchedKeywords.length / total) * 100) : 50;

    if (missingKeywords.length > 0) {
      jdRecommendations.push(
        `Incorporate missing role keywords where truthful: ${missingKeywords.slice(0, 6).join(", ")}.`
      );
    }
    if (targetRole) {
      jdRecommendations.push(`Align your resume headline and summary specifically to "${targetRole}".`);
    }
    jdRecommendations.push("Place the top 5 matching requirements from the job description in the top third of page 1.");
    if (jdMatchScore < 65) {
      jdRecommendations.push("Highlight a project or experience bullet directly demonstrating the primary stack requested in this JD.");
    }
  }

  return {
    score,
    atsCompatibility,
    summary,
    skills,
    strengths: strengths.slice(0, 5),
    weaknesses: weaknesses.slice(0, 5),
    suggestions: suggestions.slice(0, 6),
    jdMatchScore,
    matchedKeywords: matchedKeywords.slice(0, 14),
    missingKeywords: missingKeywords.slice(0, 14),
    jdRecommendations: jdRecommendations.slice(0, 4),
    analysisSource: "built-in",
  };
}

function parseJsonFromModelText(rawText) {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

async function analyzeResumeWithAI(resumeText, jobDescription = "", targetRole = "") {
  const fallback = runDeterministicResumeAnalysis(resumeText, jobDescription, targetRole);

  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());

  if (!hasGemini && !hasOpenAI) {
    return fallback;
  }

  const prompt = `You are a senior technical recruiter and ATS resume expert.
Analyze the following resume${jobDescription ? " against the target Job Description" : ""}.
Return ONLY valid JSON matching this exact structure (no markdown fences, no commentary):
{
  "score": number (0-100),
  "atsCompatibility": "High" | "Medium" | "Low",
  "summary": string (2-3 crisp sentences),
  "skills": string[] (up to 18 technical & domain skills found in the resume),
  "strengths": string[] (3-5 concise bullets),
  "weaknesses": string[] (3-5 concise bullets),
  "suggestions": string[] (4-6 actionable bullets),
  "jdMatchScore": ${jobDescription ? "number (0-100)" : "null"},
  "matchedKeywords": string[],
  "missingKeywords": string[],
  "jdRecommendations": string[]
}

${targetRole ? `TARGET ROLE: ${targetRole}\n` : ""}
RESUME TEXT:
${resumeText.slice(0, 9000)}
${jobDescription ? `\nJOB DESCRIPTION:\n${jobDescription.slice(0, 4500)}` : ""}`;

  try {
    if (hasGemini) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      const parsed = parseJsonFromModelText(response.text);
      if (parsed && typeof parsed.score === "number") {
        return {
          ...fallback,
          ...parsed,
          score: Math.min(100, Math.max(0, Math.round(parsed.score))),
          jdMatchScore:
            jobDescription && typeof parsed.jdMatchScore === "number"
              ? Math.min(100, Math.max(0, Math.round(parsed.jdMatchScore)))
              : fallback.jdMatchScore,
          analysisSource: "gemini",
        };
      }
    }
  } catch (err) {
    console.warn("Gemini resume analysis fallback triggered:", err.message);
  }

  try {
    if (hasOpenAI) {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          { role: "system", content: "Return strictly valid JSON only." },
          { role: "user", content: prompt },
        ],
      });
      const parsed = parseJsonFromModelText(completion.choices?.[0]?.message?.content);
      if (parsed && typeof parsed.score === "number") {
        return {
          ...fallback,
          ...parsed,
          score: Math.min(100, Math.max(0, Math.round(parsed.score))),
          jdMatchScore:
            jobDescription && typeof parsed.jdMatchScore === "number"
              ? Math.min(100, Math.max(0, Math.round(parsed.jdMatchScore)))
              : fallback.jdMatchScore,
          analysisSource: "openai",
        };
      }
    }
  } catch (err) {
    console.warn("OpenAI resume analysis fallback triggered:", err.message);
  }

  return fallback;
}

function buildContextAwareFallbackReply(message, context = {}) {
  const q = message.toLowerCase();
  const { user, resume, jobs = [], interviews = [] } = context;
  const firstName = user?.name ? user.name.split(" ")[0] : "there";

  const resumeSummaryLine = resume
    ? `Your saved resume (**${resume.originalName}**) currently scores **${resume.score || 0}/100** (${resume.atsCompatibility || "Unknown"} ATS compatibility) with **${(resume.skills || []).length}** detected skills.`
    : "You haven't uploaded a resume yet — uploading one in **Resume Studio** unlocks personalized ATS & job-match feedback.";

  const activeJobsCount = jobs.filter((j) => ["Saved", "Applied", "Interview"].includes(j.status)).length;
  const upcomingInterviews = interviews.filter(
    (i) => i.status === "Scheduled" && new Date(i.interviewDate) >= new Date()
  );

  if (q.includes("resume") || q.includes("ats") || q.includes("cv") || q.includes("weakness")) {
    const weaknesses = (resume?.weaknesses || []).slice(0, 3);
    const suggestions = (resume?.suggestions || []).slice(0, 4);

    if (resume && (weaknesses.length > 0 || suggestions.length > 0)) {
      return `Hi ${firstName}! Here is a tailored review based on your current resume:\n\n${resumeSummaryLine}\n\n**Top Gaps to Fix:**\n${weaknesses.map((w) => `- ${w}`).join("\n")}\n\n**Actionable Next Steps:**\n${suggestions.map((s, idx) => `${idx + 1}. ${s}`).join("\n")}\n\nTip: Paste a target Job Description in **Resume Studio** to check your exact keyword match percentage before applying.`;
    }

    return `Hi ${firstName}! ${resumeSummaryLine}\n\n**High-Impact Resume Checklist:**\n1. Lead with a crisp 2-line summary aligned to your target role.\n2. Use **Action Verb + Task + Quantified Metric** (e.g., *"Reduced page load time by 42% using React memoization"*).\n3. Keep section headings standard (**Summary, Skills, Experience, Projects, Education**) for clean ATS parsing.\n4. Include clickable **GitHub** and **LinkedIn** links.`;
  }

  if (q.includes("interview") || q.includes("mock") || q.includes("prepare") || q.includes("hr")) {
    const nextInt = upcomingInterviews[0];
    const nextLine = nextInt
      ? `You have an upcoming **${nextInt.interviewType}** interview with **${nextInt.company}** for **${nextInt.jobTitle}** on **${new Date(nextInt.interviewDate).toLocaleString()}**.`
      : `You currently have **${upcomingInterviews.length}** upcoming scheduled interviews.`;

    return `Hi ${firstName}! ${nextLine}\n\n**Focused Interview Preparation Framework:**\n1. **60-Second Pitch:** Present → Past experience/projects → Why this role.\n2. **Project Deep-Dive (STAR Method):** Be ready to defend architecture choices, trade-offs, and debugging stories from your top 2 projects.\n3. **Core Stack Refresh:** Review fundamentals relevant to ${resume?.skills?.slice(0, 4).join(", ") || "your primary stack"}.\n4. **Smart Closing Questions:** Ask about engineering workflows, onboarding expectations for the first 90 days, and team roadmap.`;
  }

  if (q.includes("job") || q.includes("apply") || q.includes("pipeline") || q.includes("plan") || q.includes("roadmap")) {
    return `Hi ${firstName}! Here is your current pipeline snapshot:\n- **Active Applications:** ${activeJobsCount} (${jobs.length} total tracked)\n- **Upcoming Interviews:** ${upcomingInterviews.length}\n- **Resume Readiness:** ${resume ? `${resume.score}/100 ATS score` : "Pending upload"}\n\n**Weekly Execution Strategy:**\n1. Target **5–8 high-fit roles/week** instead of mass-applying.\n2. Run each Job Description through **Resume Studio** to close missing keywords first.\n3. Follow up 5–7 business days after applying via LinkedIn or recruiter email.\n4. Log every stage transition in **Job Tracker** to monitor your conversion rate.`;
  }

  if (q.includes("salary") || q.includes("negotiat") || q.includes("offer")) {
    return `**Practical Salary Negotiation Guide:**\n1. **Anchor on Market Data:** Research compensation bands for your role, city, and experience level before the call.\n2. **Delay Numbers Early:** If asked early, say you'd love to learn more about the scope first and are targeting competitive market compensation.\n3. **Negotiate Total Package:** Look at base pay, joining bonus, remote flexibility, and learning stipends.\n4. **Keep Tone Collaborative:** Frame requests around value and enthusiasm for joining the team.`;
  }

  return `Hi ${firstName}! I'm **CareerPilot Copilot**.\n\n**Your Live Workspace Context:**\n- ${resumeSummaryLine}\n- **Tracked Jobs:** ${jobs.length} total (${activeJobsCount} active)\n- **Scheduled Interviews:** ${upcomingInterviews.length}\n\nAsk me anything about:\n- Reviewing your resume weaknesses & ATS score\n- Mock interview questions for your target role\n- Tailoring your skills for a specific Job Description\n- Job-search strategy & offer negotiation`;
}

async function generateCopilotReply(message, history = [], context = {}) {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());

  if (!hasGemini && !hasOpenAI) {
    return {
      reply: buildContextAwareFallbackReply(message, context),
      provider: "built-in",
    };
  }

  const { user, resume, jobs = [], interviews = [] } = context;
  const contextSummary = `User: ${user?.name || "Job Seeker"} (Target role: ${user?.targetRole || "Not specified"})
Resume: ${resume ? `${resume.originalName}, Score ${resume.score}/100, ATS ${resume.atsCompatibility}, Skills: ${(resume.skills || []).join(", ")}` : "None uploaded"}
Tracked Jobs (${jobs.length}): ${jobs.slice(0, 8).map((j) => `${j.jobTitle} @ ${j.company} [${j.status}]`).join("; ") || "None"}
Upcoming Interviews: ${interviews.filter((i) => i.status === "Scheduled").slice(0, 5).map((i) => `${i.jobTitle} @ ${i.company} on ${new Date(i.interviewDate).toDateString()}`).join("; ") || "None"}`;

  const systemPrompt = `You are CareerPilot Copilot, an insightful, practical AI career coach embedded inside a MERN career platform. Keep answers structured, concise, actionable, and grounded in the user's real workspace context below:\n${contextSummary}`;

  const recentHistory = Array.isArray(history)
    ? history.slice(-6).map((m) => `${m.sender === "user" ? "User" : "Assistant"}: ${m.text}`).join("\n")
    : "";

  try {
    if (hasGemini) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `${systemPrompt}\n\n${recentHistory ? `Recent Conversation:\n${recentHistory}\n\n` : ""}User Question: ${message}`,
      });
      if (response.text) {
        return { reply: response.text.trim(), provider: "gemini" };
      }
    }
  } catch (err) {
    console.warn("Gemini chat fallback triggered:", err.message);
  }

  try {
    if (hasOpenAI) {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0.5,
        messages: [
          { role: "system", content: systemPrompt },
          ...(Array.isArray(history)
            ? history.slice(-6).map((m) => ({
                role: m.sender === "user" ? "user" : "assistant",
                content: m.text,
              }))
            : []),
          { role: "user", content: message },
        ],
      });
      const text = completion.choices?.[0]?.message?.content;
      if (text) {
        return { reply: text.trim(), provider: "openai" };
      }
    }
  } catch (err) {
    console.warn("OpenAI chat fallback triggered:", err.message);
  }

  return {
    reply: buildContextAwareFallbackReply(message, context),
    provider: "built-in",
  };
}

module.exports = {
  analyzeResumeWithAI,
  generateCopilotReply,
};
