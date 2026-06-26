/**
 * AgentsClient Component
 * Client-side component for displaying agents with loading/error/empty states
 */

"use client";

import { useEffect, useState } from "react";
import { Agent } from "@/lib/types/agent";
import { fetchAgents } from "@/lib/agents";
import {
  AgentCard,
  AgentSkeletonGrid,
  ErrorState,
  EmptyState,
} from "@/components/agents";

type LoadingState = "loading" | "success" | "error" | "empty";

export default function AgentsClient() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [state, setState] = useState<LoadingState>("loading");
  const [error, setError] = useState<string | null>(null);

  const loadAgents = async () => {
    setState("loading");
    setError(null);

    try {
      const data = await fetchAgents();

      if (!data || data.length === 0) {
        setState("empty");
        setAgents([]);
      } else {
        setAgents(data);
        setState("success");
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to fetch agents";
      setError(errorMessage);
      setState("error");
      console.error("Error fetching agents:", err);
    }
  };

  useEffect(() => {
    loadAgents();
  }, []);

  // LOADING STATE
  if (state === "loading") {
    return (
      <div className="max-w-7xl mx-auto px-6 pb-20">
        <AgentSkeletonGrid />
      </div>
    );
  }

  // ERROR STATE
  if (state === "error") {
    return (
      <div className="max-w-7xl mx-auto px-6 pb-20">
        <ErrorState message={error || undefined} onRetry={loadAgents} />
      </div>
    );
  }

  // EMPTY STATE
  if (state === "empty") {
    return (
      <div className="max-w-7xl mx-auto px-6 pb-20">
        <EmptyState />
      </div>
    );
  }

  // SUCCESS STATE
  return (
    <div className="max-w-7xl mx-auto px-6 pb-20">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((agent) => (
          <AgentCard key={agent._id} agent={agent} />
        ))}
      </div>
    </div>
  );
}
