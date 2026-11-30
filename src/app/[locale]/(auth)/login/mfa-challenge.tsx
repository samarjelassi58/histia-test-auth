"use client";

import { useDictionary } from "next-intlayer";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import dictionary from "./page.content";
import { type MfaState, useMfaChallenge } from "./use-mfa-challenge";

export function MfaChallenge({ locale, state, onChange, onExit }: {
  locale: "fr" | "en";
  state: MfaState;
  onChange: (state: MfaState) => void;
  onExit: (expired: boolean) => void;
}) {
  const content = useDictionary(dictionary, locale);
  const {
    busy, changeMethod, digits, enterDigits, error, inputs, recoveryCode,
    resendSeconds, selectEmail, sendEmail, setRecoveryCode, verify,
  } = useMfaChallenge({ locale, state, onChange, onExit });
  const linkClass = "text-s text-primary-200 hover:text-white focus-visible:outline focus-visible:outline-white disabled:opacity-50";

  return (
    <AuthCard title={state.method === "recovery" ? content.mfaRecoveryTitle : content.mfaTitle} variant="mfa">
      {state.method === "recovery" ? (
        <form className="flex flex-col gap-3xl" onSubmit={(event) => {
          event.preventDefault();
          if (recoveryCode.trim()) void verify(recoveryCode.trim());
        }}>
          <div>
            <label htmlFor="recovery-code" className="sr-only">{content.mfaRecoveryLabel}</label>
            <Input id="recovery-code" value={recoveryCode} onChange={(event) => setRecoveryCode(event.target.value)} placeholder={content.mfaRecoveryLabel.value} autoComplete="off" className="h-[49px] rounded-[8px] border-[1.4px] border-white/40 bg-white/5 px-4" inputClassName="h-full text-s text-white placeholder:text-white/60" />
          </div>
          {error && <p role="alert" className="text-center text-sx text-danger">{error}</p>}
          <Button type="submit" variant="primary" alignment="center" isLoading={busy} disabled={!recoveryCode.trim()} className="h-[50px] w-full text-s">{content.mfaVerify}</Button>
          <button type="button" className={linkClass} disabled={busy} onClick={() => changeMethod(state.methods.includes("totp") ? "totp" : "otp")}>{content.mfaUseCode}</button>
          <p className="text-center text-s text-white/60">{content.mfaRecoveryHelp}</p>
        </form>
      ) : (
        <div className="flex flex-col gap-3xl">
          <div>
            <div className="flex justify-center gap-2 sm:gap-4" role="group" aria-label={content.mfaTitle.value}>
              {digits.map((digit, index) => (
                <input key={index} ref={(element) => { inputs.current[index] = element; }} aria-label={content.mfaDigit.value.replace("{number}", String(index + 1))} aria-invalid={!!error} inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} value={digit} disabled={busy} placeholder="0" onChange={(event) => { const value = event.target.value; enterDigits(index, value.length > 1 && value.length < 6 ? value.slice(-1) : value); }} onPaste={(event) => { event.preventDefault(); enterDigits(index, event.clipboardData.getData("text")); }} onKeyDown={(event) => {
                  if (event.key === "Backspace" && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
                  if (event.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
                  if (event.key === "ArrowRight" && index < 5) inputs.current[index + 1]?.focus();
                }} className="h-[80px] min-w-0 w-[52px] rounded-[4px] border border-white/80 bg-transparent text-center text-[32px] font-semibold text-white placeholder:text-white/20 focus:outline focus:outline-primary-200 sm:h-[100px] sm:w-[64px]" />
              ))}
            </div>
            {error && <p role="alert" className="mt-3 text-center text-sx text-danger">{error}</p>}
            <div className="mt-3 flex flex-col items-center gap-2">
              {state.methods.includes("otp") && (state.method === "totp" ? (
                <button type="button" className={linkClass} disabled={busy} onClick={selectEmail}>{content.mfaSendEmail}</button>
              ) : (
                <button type="button" className={linkClass} disabled={busy || resendSeconds > 0} onClick={() => void sendEmail()}>{resendSeconds ? content.mfaResendWait.value.replace("{seconds}", String(resendSeconds)) : content.mfaResend}</button>
              ))}
              {state.method === "otp" && state.methods.includes("totp") && <button type="button" className={linkClass} disabled={busy} onClick={() => changeMethod("totp")}>{content.mfaUseApp}</button>}
              <button type="button" className={linkClass} disabled={busy} onClick={() => changeMethod("recovery")}>{content.mfaRecovery}</button>
            </div>
          </div>
          <p className="text-center text-s text-white/60">{state.method === "otp" ? content.mfaEmailHelp : state.methods.includes("otp") ? content.mfaBothHelp : content.mfaAppHelp}</p>
        </div>
      )}
      <button type="button" className={`mt-4 block w-full ${linkClass}`} disabled={busy} onClick={() => onExit(false)}>{content.mfaBack}</button>
    </AuthCard>
  );
}
