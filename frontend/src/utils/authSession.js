export function readStoredUser(key) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function isJwtValid(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const payloadJson = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(payloadJson);
    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function clearUserSession() {
  localStorage.removeItem("userToken");
  localStorage.removeItem("userUser");
}

export function clearAdminSession() {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminUser");
}

export function getValidUserSession() {
  const token = localStorage.getItem("userToken");
  const user = readStoredUser("userUser");
  if (!isJwtValid(token) || user?.role !== "user") {
    return null;
  }
  return { token, user };
}

export function getValidAdminSession() {
  const token = localStorage.getItem("adminToken");
  const user = readStoredUser("adminUser");
  if (!isJwtValid(token) || user?.role !== "admin") {
    return null;
  }
  return { token, user };
}
