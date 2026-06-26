/**
 * Agent API utilities
 * Handles fetching agents from the backend
 */

import { Agent } from "@/lib/types/agent";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";

/**
 * Fetch all agents from the backend API
 * Uses public endpoint /api/agents which returns verified agents only
 */
export async function fetchAgents(): Promise<Agent[]> {
  try {
    const response = await fetch(`${API_BASE}/api/agents`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store", // Ensure fresh data
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const agents: Agent[] = await response.json();
    return agents;
  } catch (err) {
    console.error("Failed to fetch agents:", err);
    throw new Error("Failed to fetch agents from server");
  }
}
