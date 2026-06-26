/**
 * CSV Export utility functions
 * Generates CSV data from agent and buyer records
 */

export interface AgentExportData {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  ceaRegistrationNumber: string;
  ceaDatasetCheckStatus?: string;
  designation: string;
  createdAt: string;
  updatedAt: string;
  propertiesCount?: number;
}

export interface BuyerExportData {
  id: string;
  name: string;
  email: string;
  phone: string;
  minBudget?: string;
  maxBudget?: string;
  interests?: string;
  preferredDistricts?: string;
  preferredPropertyTypes?: string;
  createdAt: string;
}

/**
 * Convert agent records to CSV format
 */
export function agentsToCSV(agents: AgentExportData[]): string {
  const headers = [
    "ID",
    "Name",
    "Email",
    "Phone",
    "Status",
    "CEA Registration",
    "CEA Dataset Check",
    "Designation",
    "Created Date",
    "Updated Date",
    "Properties Count",
  ];

  const rows = agents.map((agent) => [
    agent.id,
    escapeCSVField(agent.name),
    agent.email,
    agent.phone || "N/A",
    agent.status,
    agent.ceaRegistrationNumber || "N/A",
    agent.ceaDatasetCheckStatus || "N/A",
    agent.designation || "N/A",
    formatDate(agent.createdAt),
    formatDate(agent.updatedAt),
    agent.propertiesCount || "0",
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.join(","))
    .join("\n");

  return csvContent;
}

/**
 * Convert buyer records to CSV format
 */
export function buyersToCSV(buyers: BuyerExportData[]): string {
  const headers = [
    "ID",
    "Name",
    "Email",
    "Phone",
    "Min Budget",
    "Max Budget",
    "Property Interests",
    "Preferred Districts",
    "Preferred Property Types",
    "Created Date",
  ];

  const rows = buyers.map((buyer) => [
    buyer.id,
    escapeCSVField(buyer.name),
    buyer.email,
    buyer.phone || "N/A",
    buyer.minBudget || "N/A",
    buyer.maxBudget || "N/A",
    escapeCSVField(buyer.interests || "N/A"),
    escapeCSVField(buyer.preferredDistricts || "N/A"),
    escapeCSVField(buyer.preferredPropertyTypes || "N/A"),
    formatDate(buyer.createdAt),
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.join(","))
    .join("\n");

  return csvContent;
}

/**
 * Escape CSV field values (handle commas, quotes, newlines)
 */
function escapeCSVField(field: string | undefined | null): string {
  if (!field) return '""';
  
  const fieldStr = String(field);
  
  if (fieldStr.includes(",") || fieldStr.includes('"') || fieldStr.includes("\n")) {
    return `"${fieldStr.replace(/"/g, '""')}"`;
  }
  
  return fieldStr;
}

/**
 * Format date to readable format
 */
function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return "N/A";
  
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "N/A";
  }
}

/**
 * Generate filename with timestamp
 */
export function generateFilename(type: "agents" | "buyers"): string {
  const timestamp = new Date().toISOString().split("T")[0];
  return `${type}_export_${timestamp}.csv`;
}
