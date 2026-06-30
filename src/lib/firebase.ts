import { Task } from "../types";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
};

const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export const isFirebaseConfigured = configured;

export type AuthUser = {
  uid: string;
  email: string;
  idToken: string;
  refreshToken?: string;
  expiresAt?: number;
};

type AuthResponse = {
  localId: string;
  email: string;
  idToken: string;
  refreshToken?: string;
  expiresIn?: string;
};

const authStorageKey = "nextmove-ai-auth";
const previousAuthStorageKeys = [
  "rescueflow-ai-auth",
  "deadline-pilot-auth",
  "last-minute-life-saver-auth",
];

function getCollectionUrl(userId: string) {
  return `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/users/${userId}/tasks`;
}

function getTaskUrl(userId: string, taskId: string) {
  return `${getCollectionUrl(userId)}/${taskId}?key=${firebaseConfig.apiKey}`;
}

function getAuthUrl(action: "signUp" | "signInWithPassword") {
  return `https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${firebaseConfig.apiKey}`;
}

function getRefreshUrl() {
  return `https://securetoken.googleapis.com/v1/token?key=${firebaseConfig.apiKey}`;
}

function getAuthHeaders(idToken?: string) {
  return {
    "Content-Type": "application/json",
    ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
  };
}

function toFirestoreFields(task: Task) {
  return {
    title: { stringValue: task.title },
    deadline: { stringValue: task.deadline },
    effortMinutes: { integerValue: task.effortMinutes },
    impact: { integerValue: task.impact },
    category: { stringValue: task.category },
    context: { stringValue: task.context },
    status: { stringValue: task.status },
    createdAt: { integerValue: task.createdAt },
  };
}

function fromFirestoreDocument(document: {
  name: string;
  fields?: Record<string, { stringValue?: string; integerValue?: string }>;
}): Task {
  const fields = document.fields ?? {};
  return {
    id: document.name.split("/").pop() ?? crypto.randomUUID(),
    title: fields.title?.stringValue ?? "Untitled task",
    deadline: fields.deadline?.stringValue ?? new Date().toISOString().slice(0, 16),
    effortMinutes: Number(fields.effortMinutes?.integerValue ?? 30),
    impact: Number(fields.impact?.integerValue ?? 3) as Task["impact"],
    category: fields.category?.stringValue ?? "General",
    context: fields.context?.stringValue ?? "",
    status: (fields.status?.stringValue ?? "todo") as Task["status"],
    createdAt: Number(fields.createdAt?.integerValue ?? Date.now()),
  };
}

export function getStoredAuthUser(): AuthUser | null {
  const saved = getStoredAuthValue();

  if (!saved) {
    return null;
  }

  try {
    const parsed = JSON.parse(saved) as AuthUser;
    return parsed.uid && parsed.email && parsed.idToken ? parsed : null;
  } catch {
    window.localStorage.removeItem(authStorageKey);
    return null;
  }
}

function getStoredAuthValue() {
  const current = window.localStorage.getItem(authStorageKey);

  if (current) {
    return current;
  }

  for (const key of previousAuthStorageKeys) {
    const previous = window.localStorage.getItem(key);

    if (previous) {
      window.localStorage.setItem(authStorageKey, previous);
      window.localStorage.removeItem(key);
      return previous;
    }
  }

  return null;
}

function persistAuthUser(user: AuthUser) {
  window.localStorage.setItem(authStorageKey, JSON.stringify(user));
}

export function clearStoredAuthUser() {
  window.localStorage.removeItem(authStorageKey);
  previousAuthStorageKeys.forEach((key) => window.localStorage.removeItem(key));
}

export async function authenticateWithEmail(
  mode: "signin" | "signup",
  email: string,
  password: string,
): Promise<AuthUser> {
  if (!configured) {
    throw new Error("Firebase is not configured yet.");
  }

  const response = await fetch(
    getAuthUrl(mode === "signup" ? "signUp" : "signInWithPassword"),
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    },
  );

  const data = (await response.json()) as AuthResponse & {
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(getFriendlyAuthError(data.error?.message));
  }

  const user = {
    uid: data.localId,
    email: data.email,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + Number(data.expiresIn ?? 3600) * 1000,
  };

  persistAuthUser(user);
  return user;
}

export async function refreshStoredAuthUser(user: AuthUser): Promise<AuthUser> {
  if (!configured || !user.refreshToken) {
    return user;
  }

  if (user.expiresAt && user.expiresAt - Date.now() > 5 * 60 * 1000) {
    return user;
  }

  const response = await fetch(getRefreshUrl(), {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      grant_type: "refresh_token",
      refresh_token: user.refreshToken,
    }),
  });

  const data = (await response.json()) as {
    id_token?: string;
    refresh_token?: string;
    expires_in?: string;
    user_id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.id_token) {
    clearStoredAuthUser();
    throw new Error(getFriendlyAuthError(data.error?.message));
  }

  const refreshedUser = {
    ...user,
    uid: data.user_id ?? user.uid,
    idToken: data.id_token,
    refreshToken: data.refresh_token ?? user.refreshToken,
    expiresAt: Date.now() + Number(data.expires_in ?? 3600) * 1000,
  };

  persistAuthUser(refreshedUser);
  return refreshedUser;
}

function getFriendlyAuthError(message?: string) {
  switch (message) {
    case "EMAIL_EXISTS":
      return "That email already has an account. Try signing in instead.";
    case "EMAIL_NOT_FOUND":
    case "INVALID_LOGIN_CREDENTIALS":
    case "INVALID_PASSWORD":
      return "The email or password does not match an account.";
    case "WEAK_PASSWORD : Password should be at least 6 characters":
      return "Use a password with at least 6 characters.";
    case "INVALID_EMAIL":
      return "Enter a valid email address.";
    default:
      return "Firebase could not complete authentication. Please try again.";
  }
}

export function subscribeToTasks(
  user: AuthUser,
  onTasks: (tasks: Task[]) => void,
) {
  if (!configured) {
    return () => undefined;
  }

  let active = true;

  async function loadTasks() {
    try {
      const response = await fetch(
        `${getCollectionUrl(user.uid)}?key=${firebaseConfig.apiKey}&orderBy=createdAt desc`,
        { headers: getAuthHeaders(user.idToken) },
      );

      if (!response.ok) {
        return;
      }

      const data = await response.json();
      if (active && Array.isArray(data.documents)) {
        onTasks(data.documents.map(fromFirestoreDocument));
      }
    } catch (error) {
      console.warn("Firebase REST sync unavailable:", error);
    }
  }

  void loadTasks();
  const intervalId = window.setInterval(loadTasks, 30000);

  return () => {
    active = false;
    window.clearInterval(intervalId);
  };
}

export async function saveTask(task: Task, user?: AuthUser | null) {
  if (!configured) {
    return;
  }

  if (!user) {
    return;
  }

  await fetch(getTaskUrl(user.uid, task.id), {
    method: "PATCH",
    headers: getAuthHeaders(user.idToken),
    body: JSON.stringify({
      fields: toFirestoreFields(task),
    }),
  });
}
