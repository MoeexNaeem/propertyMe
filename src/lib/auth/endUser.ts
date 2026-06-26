/** Buyers and agents share favorites, saved searches, etc. */
export function isEndUserRole(role: string | undefined): boolean {
  return role === "buyer" || role === "agent";
}

export function canUseFavoritesAndSavedSearches(user: {
  role?: string;
} | null | undefined): boolean {
  return user != null && isEndUserRole(user.role);
}
