import {
  ceaCheckToUserFields,
  verifyAgentAgainstCeaDataset,
  type CeaDatasetCheckResult,
} from "@/lib/cea/ceaDataset";
import {
  ceaPhoneDatasetExists,
  phoneCheckToUserFields,
  verifyPhoneAgainstCeaPhoneDataset,
} from "@/lib/cea/ceaPhoneDataset";
import {
  CeaPhoneCheckStatus,
  resolveCombinedCeaVerification,
  verifyPhoneAgainstCeaPublicRegister,
  type CeaPhoneCheckResult,
} from "@/lib/cea/ceaPublicRegister";
import User, {
  CeaDatasetCheckStatus,
  CeaPhoneCheckStatus as UserCeaPhoneCheckStatus,
  VerificationStatus,
} from "@/lib/models/User";

export interface AgentCeaVerificationResult {
  ceaCheck: CeaDatasetCheckResult;
  phoneCheck: CeaPhoneCheckResult;
  phoneDatasetAvailable: boolean;
  combined: { verified: boolean; message: string };
}

export async function runAgentCeaPhoneCheck(input: {
  phone: string;
  fullName: string;
  ceaRegistrationNumber: string;
}): Promise<{
  result: CeaPhoneCheckResult;
  phoneDatasetAvailable: boolean;
}> {
  const phoneDatasetAvailable = ceaPhoneDatasetExists();

  let result =
    (await verifyPhoneAgainstCeaPhoneDataset({
      phone: input.phone,
      ceaRegistrationNumber: input.ceaRegistrationNumber,
    })) ??
    (await verifyPhoneAgainstCeaPublicRegister({
      phone: input.phone,
      fullName: input.fullName,
      ceaRegistrationNumber: input.ceaRegistrationNumber,
    }));

  if (
    !phoneDatasetAvailable &&
    result.status === CeaPhoneCheckStatus.UNAVAILABLE
  ) {
    result = {
      ...result,
      status: CeaPhoneCheckStatus.FORMAT_VALIDATED,
    };
  }

  return { result, phoneDatasetAvailable };
}

export async function runFullAgentCeaVerification(input: {
  fullName: string;
  phone: string;
  ceaRegistrationNumber: string;
}): Promise<AgentCeaVerificationResult> {
  const ceaCheck = await verifyAgentAgainstCeaDataset({
    fullName: input.fullName,
    ceaRegistrationNumber: input.ceaRegistrationNumber,
  });

  const { result: phoneCheck, phoneDatasetAvailable } =
    await runAgentCeaPhoneCheck({
      phone: input.phone,
      fullName: input.fullName,
      ceaRegistrationNumber: input.ceaRegistrationNumber,
    });

  const combined = resolveCombinedCeaVerification({
    datasetStatus: ceaCheck.status,
    phoneStatus: phoneCheck.status,
    phoneDatasetAvailable,
  });

  return { ceaCheck, phoneCheck, phoneDatasetAvailable, combined };
}

export function agentCeaVerificationToUserFields(
  result: AgentCeaVerificationResult,
  options?: { updateVerificationStatus?: boolean }
): Record<string, unknown> {
  const fields: Record<string, unknown> = {
    ...ceaCheckToUserFields(result.ceaCheck),
    ...phoneCheckToUserFields(result.phoneCheck),
  };

  if (options?.updateVerificationStatus) {
    fields.isVerified = result.combined.verified;
    fields.verificationStatus = result.combined.verified
      ? VerificationStatus.VERIFIED
      : VerificationStatus.PENDING;
  }

  return fields;
}

function isStaleCeaError(error: string | null | undefined): boolean {
  if (!error) return false;
  return (
    error.includes("ENOENT") ||
    error.includes("no such file") ||
    error.includes("/dataset/CEA.csv")
  );
}

export interface RecheckAgentVerificationResult {
  id: string;
  datasetStatus: string;
  phoneStatus: string;
  verified: boolean;
  previousDatasetStatus?: string;
  previousPhoneStatus?: string;
}

export async function recheckStaleAgentVerifications(input?: {
  agentIds?: string[];
}): Promise<{ updated: number; results: RecheckAgentVerificationResult[] }> {
  const query: Record<string, unknown> = {
    role: "agent",
    isDeleted: { $ne: true },
  };

  if (input?.agentIds?.length) {
    query._id = { $in: input.agentIds };
  } else {
    const stalePhoneStatuses = [
      UserCeaPhoneCheckStatus.NOT_CHECKED,
      UserCeaPhoneCheckStatus.FAILED,
      UserCeaPhoneCheckStatus.UNAVAILABLE,
      UserCeaPhoneCheckStatus.FORMAT_VALIDATED,
    ];

    query.$or = [
      { ceaDatasetCheckStatus: CeaDatasetCheckStatus.NOT_CHECKED },
      { ceaDatasetCheckStatus: { $exists: false } },
      { ceaDatasetCheckStatus: CeaDatasetCheckStatus.NOT_FOUND },
      {
        ceaDatasetCheckStatus: CeaDatasetCheckStatus.ERROR,
        ceaDatasetError: { $regex: /ENOENT|no such file|CEA\.csv/i },
      },
      { ceaPhoneCheckStatus: { $in: stalePhoneStatuses } },
      { ceaPhoneCheckStatus: { $exists: false } },
    ];
  }

  const agents = await User.find(query)
    .select(
      "_id name phone ceaRegistrationNumber ceaDatasetCheckStatus ceaDatasetError ceaPhoneCheckStatus verificationStatus"
    )
    .lean();

  let updated = 0;
  const results: RecheckAgentVerificationResult[] = [];

  for (const agent of agents) {
    const previousDatasetStatus = agent.ceaDatasetCheckStatus;
    const previousPhoneStatus = agent.ceaPhoneCheckStatus;
    const previousError = agent.ceaDatasetError;

    if (
      !input?.agentIds?.length &&
      previousDatasetStatus === CeaDatasetCheckStatus.ERROR &&
      !isStaleCeaError(previousError)
    ) {
      continue;
    }

    const verification = await runFullAgentCeaVerification({
      fullName: agent.name ?? "",
      phone: agent.phone ?? "",
      ceaRegistrationNumber: agent.ceaRegistrationNumber ?? "",
    });

    const updateFields = agentCeaVerificationToUserFields(verification);

    if (agent.verificationStatus === VerificationStatus.PENDING) {
      updateFields.isVerified = verification.combined.verified;
      updateFields.verificationStatus = verification.combined.verified
        ? VerificationStatus.VERIFIED
        : VerificationStatus.PENDING;
    }

    await User.updateOne({ _id: agent._id }, { $set: updateFields });

    updated += 1;
    results.push({
      id: String(agent._id),
      datasetStatus: verification.ceaCheck.status,
      phoneStatus: verification.phoneCheck.status,
      verified: verification.combined.verified,
      previousDatasetStatus,
      previousPhoneStatus,
    });
  }

  return { updated, results };
}
