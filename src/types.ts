export type TaskStatus = "todo" | "doing" | "done";

export type Task = {
  id: string;
  title: string;
  deadline: string;
  effortMinutes: number;
  impact: 1 | 2 | 3 | 4 | 5;
  category: string;
  context: string;
  status: TaskStatus;
  createdAt: number;
};

export type RescuePlan = {
  priorityScore: number;
  urgencyLabel: string;
  nextAction: string;
  reason: string;
  schedule: Array<{
    time: string;
    action: string;
  }>;
  blockers: string[];
  microSteps: string[];
  habitNudge: string;
};

export type Habit = {
  id: string;
  label: string;
  streak: number;
  target: string;
};
