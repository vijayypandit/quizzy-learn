export interface PendingOtpSignup {
  name: string;
  email: string;
  password: string;
  registerAsInstitute: boolean;
  instituteName?: string;
  registrationReason?: string;
  otp: string;
  expiresAt: number;
  supabaseUserId?: string;
}

const otpGlobal = globalThis as unknown as {
  pendingOtpStore?: Map<string, PendingOtpSignup>;
};

if (!otpGlobal.pendingOtpStore) {
  otpGlobal.pendingOtpStore = new Map<string, PendingOtpSignup>();
}

export function getPendingOtpStore() {
  return otpGlobal.pendingOtpStore!;
}
