"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useChangePassword } from "@/lib/hooks";
import { toast } from "sonner";

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "12+ characters", met: password.length >= 12 },
    { label: "Lowercase letter", met: /[a-z]/.test(password) },
    { label: "Uppercase letter", met: /[A-Z]/.test(password) },
    { label: "Number", met: /\d/.test(password) },
    { label: "Symbol", met: /[^A-Za-z0-9]/.test(password) },
  ];

  if (!password) return null;

  return (
    <div className="space-y-1.5">
      {checks.map((check) => (
        <div key={check.label} className="flex items-center gap-2 text-xs">
          <div
            className={`h-1.5 w-1.5 rounded-full ${
              check.met ? "bg-green-500" : "bg-muted-foreground/30"
            }`}
          />
          <span className={check.met ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
            {check.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const changePassword = useChangePassword();

  const passwordsMatch = newPassword === confirmPassword;
  const canSubmit = currentPassword && newPassword && confirmPassword && passwordsMatch;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    changePassword.mutate(
      { current_password: currentPassword, new_password: newPassword },
      {
        onSuccess: () => {
          toast.success("Password changed successfully. All other sessions have been invalidated.");
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
        },
        onError: (error: Error) => {
          toast.error(error instanceof Error ? error.message : "Failed to change password");
        },
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Lock className="h-4 w-4" />
          Change Password
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="current_password" className="text-xs font-medium text-muted-foreground">
              Current password
            </label>
            <Input
              id="current_password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="new_password" className="text-xs font-medium text-muted-foreground">
              New password
            </label>
            <Input
              id="new_password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={12}
            />
            <PasswordStrength password={newPassword} />
          </div>
          <div className="space-y-2">
            <label htmlFor="confirm_new_password" className="text-xs font-medium text-muted-foreground">
              Confirm new password
            </label>
            <Input
              id="confirm_new_password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            {confirmPassword && !passwordsMatch && (
              <p className="text-xs text-destructive">Passwords do not match</p>
            )}
          </div>
          {changePassword.error && (
            <p className="text-sm text-destructive">
              {changePassword.error instanceof Error
                ? changePassword.error.message
                : "Failed to change password"}
            </p>
          )}
          <Button type="submit" size="sm" disabled={!canSubmit || changePassword.isPending}>
            {changePassword.isPending ? "Changing..." : "Change password"}
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}
