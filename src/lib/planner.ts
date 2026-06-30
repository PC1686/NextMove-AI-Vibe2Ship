import { RescuePlan, Task } from "../types";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

export function getPriorityScore(task: Task) {
  const minutesUntilDeadline =
    (new Date(task.deadline).getTime() - Date.now()) / 60000;
  const urgency = Math.max(0, 100 - Math.max(minutesUntilDeadline, 0) / 12);
  const impact = task.impact * 16;
  const effortPenalty = Math.min(task.effortMinutes / 6, 30);

  return Math.round(Math.min(100, urgency + impact - effortPenalty));
}

export function buildFallbackPlan(task: Task): RescuePlan {
  const score = getPriorityScore(task);
  const urgent = score >= 80;
  const soon = score >= 60;

  return {
    priorityScore: score,
    urgencyLabel: urgent ? "Critical rescue" : soon ? "High priority" : "Plan calmly",
    nextAction: `Open ${task.category.toLowerCase()} materials and spend 10 minutes producing the first visible deliverable.`,
    reason:
      "The score combines deadline pressure, task impact, and required effort so you act on the task most likely to hurt if ignored.",
    schedule: [
      { time: "Now + 0 min", action: "Clarify the exact output and success criteria." },
      { time: "Now + 10 min", action: "Create the first rough version without polishing." },
      { time: "Now + 35 min", action: "Fix the highest-impact missing pieces." },
      { time: "Now + 55 min", action: "Submit, send, pay, or schedule the next handoff." },
    ],
    blockers: [
      "Perfectionism delaying the first draft",
      "Unclear deliverable or missing materials",
      "Notification distractions during the rescue window",
    ],
    microSteps: [
      "Set a 25-minute focus timer",
      "Write the final deliverable title",
      "List only three must-have points",
      "Do the smallest irreversible action",
    ],
    habitNudge:
      "After finishing, add a 5-minute daily review habit so tomorrow’s urgent task appears before it becomes a fire.",
  };
}

export async function generateRescuePlan(task: Task): Promise<RescuePlan> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    return buildFallbackPlan(task);
  }

  const fallback = buildFallbackPlan(task);
  const prompt = `
You are NextMove AI, an agentic productivity companion.
Create a concise JSON rescue plan for this task.

Task:
${JSON.stringify(task, null, 2)}

Rules:
- Return only valid JSON.
- Do not include markdown.
- priorityScore must be 0-100.
- schedule must contain 4 actionable time blocks.
- nextAction must be immediately executable in under 10 minutes.
- Make the plan personalized to the task context.

JSON shape:
{
  "priorityScore": number,
  "urgencyLabel": string,
  "nextAction": string,
  "reason": string,
  "schedule": [{"time": string, "action": string}],
  "blockers": string[],
  "microSteps": string[],
  "habitNudge": string
}
`;

  try {
    const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.45,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini returned ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return { ...fallback, ...JSON.parse(text) };
  } catch (error) {
    console.warn("Using offline rescue planner:", error);
    return fallback;
  }
}

export function getCalendarUrl(task: Task) {
  const start = new Date();
  const end = new Date(start.getTime() + Math.max(15, task.effortMinutes) * 60000);
  const format = (date: Date) =>
    date.toISOString().replace(/-/g, "").replace(/:/g, "").split(".")[0] + "Z";

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Rescue: ${task.title}`,
    details: `NextMove AI focus block. Context: ${task.context}`,
    dates: `${format(start)}/${format(end)}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
