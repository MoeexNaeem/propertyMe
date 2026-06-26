"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, FC } from "react";

interface LoginErrorHandlerProps {
  onError: (message: string) => void;
}

export const LoginErrorHandler: FC<LoginErrorHandlerProps> = ({ onError }) => {
  const searchParams = useSearchParams();

  useEffect(() => {
    const errorCode = searchParams.get("error");
    if (!errorCode) return;

    const errorMap: Record<string, string> = {
      AccountNotFound: "Account not found. Please sign up first.",
      OAuthSignin: "Google authentication failed. Please try again.",
      AccessDenied: "Google sign-in was cancelled.",
      Configuration: "Google sign-in is not properly configured.",
      Unauthorized: "Your account is not permitted to sign in here.",
      NoEmail: "Could not retrieve email from Google. Please try again.",
    };

    onError(errorMap[errorCode] || "Google sign-in failed. Please try again.");
  }, [searchParams, onError]);

  return null;
};
