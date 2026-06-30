import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BellRing,
  BrainCircuit,
  CalendarPlus,
  CheckCircle2,
  Flame,
  LockKeyhole,
  LogOut,
  Mail,
  Mic,
  Rocket,
  ShieldAlert,
  Sparkles,
  Target,
  UserPlus,
} from "lucide-react";
import { useVoiceInput } from "./hooks/useVoiceInput";
import {
  AuthUser,
  authenticateWithEmail,
  clearStoredAuthUser,
  getStoredAuthUser,
  isFirebaseConfigured,
  refreshStoredAuthUser,
  saveTask,
  subscribeToTasks,
} from "./lib/firebase";
import { generateRescuePlan, getCalendarUrl, getPriorityScore } from "./lib/planner";
import { Habit, RescuePlan, Task } from "./types";

const demoTasks: Task[] = [
  {
    id: "demo-1",
    title: "Submit AI hackathon prototype",
    deadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString().slice(0, 16),
    effortMinutes: 150,
    impact: 5,
    category: "Hackathon",
    context: "Need a clear demo, Google tech usage, and judging pitch before final submission.",
    status: "doing",
    createdAt: Date.now() - 10000,
  },
  {
    id: "demo-2",
    title: "Pay electricity bill",
    deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    effortMinutes: 10,
    impact: 4,
    category: "Bills",
    context: "Avoid late fee and service disruption.",
    status: "todo",
    createdAt: Date.now() - 5000,
  },
  {
    id: "demo-3",
    title: "Prepare interview answers",
    deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    effortMinutes: 90,
    impact: 5,
    category: "Career",
    context: "Behavioral questions, project explanation, and company research.",
    status: "todo",
    createdAt: Date.now(),
  },
];

const habits: Habit[] = [
  { id: "h1", label: "5-minute deadline scan", streak: 6, target: "Daily" },
  { id: "h2", label: "First draft before polish", streak: 3, target: "Work blocks" },
  { id: "h3", label: "Night-before calendar check", streak: 9, target: "Evening" },
];

type TaskDraft = Omit<Task, "id" | "status" | "createdAt">;

const createEmptyTask = (): TaskDraft => ({
  title: "",
  deadline: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16),
  effortMinutes: 45,
  impact: 4 as const,
  category: "Assignment",
  context: "",
});

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredAuthUser());
  const [tasks, setTasks] = useState<Task[]>(demoTasks);
  const [selectedId, setSelectedId] = useState(demoTasks[0].id);
  const [draft, setDraft] = useState(createEmptyTask());
  const [plan, setPlan] = useState<RescuePlan | null>(null);
  const [planning, setPlanning] = useState(false);
  const [restoringSession, setRestoringSession] = useState(Boolean(authUser));

  const selectedTask = tasks.find((task) => task.id === selectedId) ?? tasks[0];

  const sortedTasks = useMemo(
    () =>
      [...tasks].sort(
        (left, right) => getPriorityScore(right) - getPriorityScore(left),
      ),
    [tasks],
  );

  const rescuedCount = tasks.filter((task) => task.status === "done").length;

  const voice = useVoiceInput((text) => {
    setDraft((current) => ({
      ...current,
      title: text,
      context: `Captured by voice: "${text}".`,
    }));
  });

  useEffect(() => {
    if (!authUser) {
      setRestoringSession(false);
      return;
    }

    let active = true;
    const currentUser = authUser;

    async function restoreSession() {
      try {
        const refreshedUser = await refreshStoredAuthUser(currentUser);

        if (active) {
          setAuthUser(refreshedUser);
        }
      } catch (error) {
        console.warn("Could not restore Firebase session:", error);

        if (active) {
          setAuthUser(null);
        }
      } finally {
        if (active) {
          setRestoringSession(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !authUser) {
      return;
    }

    return subscribeToTasks(authUser, (cloudTasks) => {
      if (cloudTasks.length) {
        setTasks(cloudTasks);
        setSelectedId(cloudTasks[0].id);
      }
    });
  }, [authUser]);

  useEffect(() => {
    void createPlan(selectedTask);
  }, [selectedTask?.id]);

  async function createPlan(task: Task) {
    if (!task) {
      return;
    }

    setPlanning(true);
    setPlan(await generateRescuePlan(task));
    setPlanning(false);
  }

  async function addTask() {
    if (!draft.title.trim()) {
      return;
    }

    const task: Task = {
      ...draft,
      id: crypto.randomUUID(),
      status: "todo",
      createdAt: Date.now(),
    };

    setTasks((current) => [task, ...current]);
    setSelectedId(task.id);
    setDraft(createEmptyTask());
    await saveTask(task, authUser);
  }

  function updateStatus(taskId: string, status: Task["status"]) {
    const nextTask = tasks.find((task) => task.id === taskId);

    if (nextTask) {
      void saveTask({ ...nextTask, status }, authUser);
    }

    setTasks((current) =>
      current.map((task) => (task.id === taskId ? { ...task, status } : task)),
    );
  }

  function signOut() {
    clearStoredAuthUser();
    setAuthUser(null);
    setTasks(demoTasks);
    setSelectedId(demoTasks[0].id);
  }

  if (!authUser) {
    return <AuthGate onAuthenticated={setAuthUser} />;
  }

  if (restoringSession) {
    return (
      <main className="auth-shell">
        <section className="auth-card session-card">
          <span className="auth-icon">
            <LockKeyhole size={22} />
          </span>
          <h2>Restoring your session</h2>
          <p>Keeping you signed in to NextMove AI...</p>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <nav className="topbar">
        <div>
          <span className="topbar-kicker">Secure workspace</span>
          <strong>{authUser.email}</strong>
        </div>
        <button className="ghost-button" onClick={signOut}>
          <LogOut size={17} /> Sign out
        </button>
      </nav>

      <section className="hero">
        <div>
          <p className="eyebrow">
            <Sparkles size={16} /> Google AI + Firebase productivity agent
          </p>
          <h1>NextMove AI</h1>
          <p className="hero-copy">
            An AI companion that does not merely remind you. It triages deadlines,
            creates rescue plans, opens Google Calendar focus blocks, and nudges the
            next meaningful action before the task catches fire.
          </p>
          <div className="hero-actions">
            <button onClick={() => void createPlan(selectedTask)}>
              <BrainCircuit size={18} /> Generate AI rescue plan
            </button>
            <a className="secondary-action" href="#new-task">
              Add urgent task
            </a>
          </div>
        </div>
        <div className="score-card">
          <span>Deadline Risk</span>
          <strong>{plan?.priorityScore ?? getPriorityScore(selectedTask)}%</strong>
          <p>{plan?.urgencyLabel ?? "Analyzing urgency"}</p>
        </div>
      </section>

      <section className="metrics-grid">
        <Metric icon={<ShieldAlert />} label="At-risk tasks" value={tasks.length - rescuedCount} />
        <Metric icon={<CheckCircle2 />} label="Rescued" value={rescuedCount} />
        <Metric icon={<Flame />} label="Habit streak" value={`${Math.max(...habits.map((habit) => habit.streak))}d`} />
        <Metric icon={<Rocket />} label="AI mode" value={import.meta.env.VITE_GEMINI_API_KEY ? "Gemini" : "Offline"} />
      </section>

      <section className="workspace">
        <aside className="panel task-list">
          <div className="section-title">
            <h2>Priority Radar</h2>
            <span>{isFirebaseConfigured ? "Firebase sync on" : "Local demo mode"}</span>
          </div>
          {sortedTasks.map((task) => (
            <button
              className={`task-card ${task.id === selectedTask.id ? "active" : ""}`}
              key={task.id}
              onClick={() => setSelectedId(task.id)}
            >
              <div>
                <strong>{task.title}</strong>
                <span>{task.category} · {task.effortMinutes} min</span>
              </div>
              <b>{getPriorityScore(task)}</b>
            </button>
          ))}
        </aside>

        <section className="panel agent-panel">
          <div className="section-title">
            <h2>Agentic Rescue Plan</h2>
            <span>{planning ? "Thinking..." : "Ready to act"}</span>
          </div>
          <div className="selected-task">
            <p className="eyebrow">
              <BellRing size={16} /> {new Date(selectedTask.deadline).toLocaleString()}
            </p>
            <h3>{selectedTask.title}</h3>
            <p>{selectedTask.context}</p>
          </div>

          <div className="next-action">
            <span>Do this now</span>
            <strong>{plan?.nextAction ?? "Generate a plan to reveal the next action."}</strong>
            <p>{plan?.reason}</p>
          </div>

          <div className="timeline">
            {plan?.schedule.map((item) => (
              <div key={`${item.time}-${item.action}`}>
                <span>{item.time}</span>
                <p>{item.action}</p>
              </div>
            ))}
          </div>

          <div className="agent-actions">
            <a href={getCalendarUrl(selectedTask)} target="_blank" rel="noreferrer">
              <CalendarPlus size={18} /> Add Google Calendar focus block
            </a>
            <button onClick={() => updateStatus(selectedTask.id, "done")}>
              <CheckCircle2 size={18} /> Mark rescued
            </button>
          </div>
        </section>

        <aside className="panel">
          <div className="section-title">
            <h2>Blocker Shield</h2>
            <span>Context-aware</span>
          </div>
          <ul className="insight-list">
            {plan?.blockers.map((blocker) => <li key={blocker}>{blocker}</li>)}
          </ul>
          <h3>Micro-steps</h3>
          <ul className="insight-list micro">
            {plan?.microSteps.map((step) => <li key={step}>{step}</li>)}
          </ul>
          <div className="habit-nudge">
            <Target size={18} />
            <p>{plan?.habitNudge}</p>
          </div>
        </aside>
      </section>

      <section className="lower-grid">
        <form
          id="new-task"
          className="panel task-form"
          onSubmit={(event) => {
            event.preventDefault();
            void addTask();
          }}
        >
          <div className="section-title">
            <h2>Add a Commitment</h2>
            <button type="button" className="voice-button" onClick={voice.start} disabled={!voice.supported}>
              <Mic size={16} /> {voice.listening ? "Listening" : "Voice"}
            </button>
          </div>
          <input
            placeholder="What might you miss?"
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
          />
          <textarea
            placeholder="Context, constraints, links, people involved..."
            value={draft.context}
            onChange={(event) => setDraft({ ...draft, context: event.target.value })}
          />
          <div className="form-grid">
            <label>
              Deadline
              <input
                type="datetime-local"
                value={draft.deadline}
                onChange={(event) => setDraft({ ...draft, deadline: event.target.value })}
              />
            </label>
            <label>
              Effort minutes
              <input
                type="number"
                min="5"
                value={draft.effortMinutes}
                onChange={(event) =>
                  setDraft({ ...draft, effortMinutes: Number(event.target.value) })
                }
              />
            </label>
            <label>
              Impact
              <select
                value={draft.impact}
                onChange={(event) =>
                  setDraft({ ...draft, impact: Number(event.target.value) as Task["impact"] })
                }
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Category
              <input
                value={draft.category}
                onChange={(event) => setDraft({ ...draft, category: event.target.value })}
              />
            </label>
          </div>
          <button type="submit">Create task and plan rescue</button>
        </form>

        <section className="panel">
          <div className="section-title">
            <h2>Habit Engine</h2>
            <span>Prevents future chaos</span>
          </div>
          <div className="habits">
            {habits.map((habit) => (
              <div className="habit" key={habit.id}>
                <span>{habit.target}</span>
                <strong>{habit.label}</strong>
                <p>{habit.streak} day streak</p>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}

function AuthGate({ onAuthenticated }: { onAuthenticated: (user: AuthUser) => void }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitAuth() {
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Email and password are both required.");
      return;
    }

    setLoading(true);

    try {
      const user = await authenticateWithEmail(mode, email.trim(), password);
      onAuthenticated(user);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <p className="eyebrow">
          <Sparkles size={16} /> Firebase email authentication
        </p>
        <h1>Protect the rescue plan before the deadline storm arrives.</h1>
        <p>
          Sign in to sync your urgent tasks securely with Firebase. New here? Create
          an account with email and password in a few seconds.
        </p>
        <div className="auth-highlights">
          <span>Private task space</span>
          <span>Email/password access</span>
          <span>Firebase token sync</span>
        </div>
      </section>

      <form
        className="auth-card"
        onSubmit={(event) => {
          event.preventDefault();
          void submitAuth();
        }}
      >
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            className={mode === "signin" ? "active" : ""}
            onClick={() => setMode("signin")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "signup" ? "active" : ""}
            onClick={() => setMode("signup")}
          >
            Sign up
          </button>
        </div>

        <div>
          <span className="auth-icon">
            {mode === "signin" ? <LockKeyhole size={22} /> : <UserPlus size={22} />}
          </span>
          <h2>{mode === "signin" ? "Welcome back" : "Create your account"}</h2>
          <p>
            {mode === "signin"
              ? "Continue to your AI deadline dashboard."
              : "Start a synced workspace for your commitments."}
          </p>
        </div>

        {!isFirebaseConfigured && (
          <p className="auth-error">Add your Firebase keys to the .env file first.</p>
        )}

        <label className="auth-field">
          Email address
          <span>
            <Mail size={18} />
            <input
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </span>
        </label>

        <label className="auth-field">
          Password
          <span>
            <LockKeyhole size={18} />
            <input
              type="password"
              placeholder="Minimum 6 characters"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </span>
        </label>

        {error && <p className="auth-error">{error}</p>}

        <button className="auth-submit" type="submit" disabled={loading || !isFirebaseConfigured}>
          {loading ? "Connecting..." : mode === "signin" ? "Sign in securely" : "Create account"}
        </button>

        <p className="auth-switch">
          {mode === "signin" ? "Need an account?" : "Already have an account?"}
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode(mode === "signin" ? "signup" : "signin");
            }}
          >
            {mode === "signin" ? "Sign up" : "Sign in"}
          </button>
        </p>
      </form>
    </main>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="metric">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
