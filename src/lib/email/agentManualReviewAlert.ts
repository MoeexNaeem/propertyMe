const DEFAULT_AGENT_PHONE_CHECK_ALERT_EMAIL = "pptymesg@gmail.com";

export function getAgentPhoneCheckAlertEmail(): string {
  return (
    process.env.Email_for_agent_phone_check_alert?.trim() ||
    DEFAULT_AGENT_PHONE_CHECK_ALERT_EMAIL
  );
}

export function agentSignupRequiresManualReview(verified: boolean): boolean {
  return !verified;
}
