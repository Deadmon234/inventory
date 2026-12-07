export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:3001";

const SESSION_TOKEN_KEY = "peex.accessToken";
const SESSION_USER_KEY = "peex.user";
const SESSION_CHANGE_EVENT = "peex-session-change";
let cachedUserValue: string | null | undefined;
let cachedUser: SessionUser | null = null;
let refreshRequest: Promise<string | null> | null = null;

export type SessionUser = {
  id: string;
  email: string;
  role: string;
};

export type LoginResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: SessionUser;
};

function isLoginResponse(value: unknown): value is LoginResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if (
    !("accessToken" in value) ||
    typeof value.accessToken !== "string" ||
    !("tokenType" in value) ||
    value.tokenType !== "Bearer" ||
    !("expiresIn" in value) ||
    typeof value.expiresIn !== "number" ||
    !("user" in value) ||
    typeof value.user !== "object" ||
    value.user === null
  ) {
    return false;
  }
  return (
    "id" in value.user &&
    typeof value.user.id === "string" &&
    "email" in value.user &&
    typeof value.user.email === "string" &&
    "role" in value.user &&
    typeof value.user.role === "string"
  );
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.sessionStorage.getItem(SESSION_TOKEN_KEY);
}

export function getServerAccessToken(): null {
  return null;
}

export function subscribeToSession(callback: () => void): () => void {
  window.addEventListener(SESSION_CHANGE_EVENT, callback);
  return () => window.removeEventListener(SESSION_CHANGE_EVENT, callback);
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") {
    return null;
  }
  const serializedUser = window.sessionStorage.getItem(SESSION_USER_KEY);
  if (serializedUser === cachedUserValue) {
    return cachedUser;
  }
  cachedUserValue = serializedUser;
  if (!serializedUser) {
    cachedUser = null;
    return cachedUser;
  }

  try {
    const user: unknown = JSON.parse(serializedUser);
    if (
      typeof user === "object" &&
      user !== null &&
      "id" in user &&
      typeof user.id === "string" &&
      "email" in user &&
      typeof user.email === "string" &&
      "role" in user &&
      typeof user.role === "string"
    ) {
      cachedUser = { id: user.id, email: user.email, role: user.role };
      return cachedUser;
    }
  } catch {
    cachedUser = null;
    return cachedUser;
  }
  cachedUser = null;
  return cachedUser;
}

export function getServerSessionUser(): null {
  return null;
}

export function saveSession(session: LoginResponse): void {
  window.sessionStorage.setItem(SESSION_TOKEN_KEY, session.accessToken);
  window.sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(session.user));
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

export function clearSession(): void {
  window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
  window.sessionStorage.removeItem(SESSION_USER_KEY);
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

function refreshAccessToken(): Promise<string | null> {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "X-PEEX-Refresh": "1",
        },
        credentials: "include",
        cache: "no-store",
      });
      const responseBody = await response.text();
      if (response.status === 401) {
        clearSession();
        return null;
      }
      if (!response.ok) {
        throw new ApiError(
          `Le renouvellement de session a échoué (${response.status}).`,
          response.status,
        );
      }

      let session: unknown;
      try {
        session = JSON.parse(responseBody);
      } catch {
        throw new ApiError(
          "La réponse de renouvellement de session n’est pas un JSON valide.",
          response.status,
        );
      }
      if (!isLoginResponse(session)) {
        throw new ApiError(
          "La réponse de renouvellement de session est incomplète.",
          response.status,
        );
      }
      saveSession(session);
      return session.accessToken;
    })().finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

export async function requestApi<T>(
  path: string,
  init: RequestInit = {},
): Promise<T | undefined> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) {
    headers.set("Content-Type", "application/json");
  }

  const accessToken = getAccessToken();
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const requestOptions: RequestInit = {
    ...init,
    headers,
    cache: "no-store",
    credentials: "include",
  };
  let response = await fetch(`${API_BASE_URL}${path}`, requestOptions);
  if (
    response.status === 401 &&
    accessToken &&
    path !== "/api/auth/login" &&
    path !== "/api/auth/refresh"
  ) {
    const refreshedAccessToken = await refreshAccessToken();
    if (refreshedAccessToken) {
      headers.set("Authorization", `Bearer ${refreshedAccessToken}`);
      response = await fetch(`${API_BASE_URL}${path}`, requestOptions);
    }
  }
  const responseBody = await response.text();

  if (!response.ok) {
    if (response.status === 401 && accessToken && path !== "/api/auth/login") {
      clearSession();
    }
    let message = `La requête a échoué (${response.status}).`;
    if (responseBody) {
      try {
        const errorBody: unknown = JSON.parse(responseBody);
        if (
          typeof errorBody === "object" &&
          errorBody !== null &&
          "message" in errorBody
        ) {
          const apiMessage = errorBody.message;
          if (typeof apiMessage === "string") {
            message = apiMessage;
          } else if (
            Array.isArray(apiMessage) &&
            apiMessage.every((entry) => typeof entry === "string")
          ) {
            message = apiMessage.join(" ");
          }
        }
      } catch {
        message = responseBody;
      }
    }
    throw new ApiError(message, response.status);
  }

  if (!responseBody) {
    return undefined;
  }

  try {
    return JSON.parse(responseBody) as T;
  } catch {
    throw new ApiError("La réponse du serveur n’est pas un JSON valide.", response.status);
  }
}
