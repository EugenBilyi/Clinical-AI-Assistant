"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { RequiredMark } from "@/components/form/required-mark";
import { ApiError, apiMutation } from "@/lib/api/client";

const schema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8),
});

type FormValues = z.infer<typeof schema>;

export function ChangePasswordForm() {
  const t = useTranslations();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function submit(values: FormValues) {
    try {
      await apiMutation("/api/auth/change-password", "POST", values);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      const apiError = error as ApiError;
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as keyof FormValues, { message });
      }
      toast.error(t(`errors.${apiError.code}`));
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(submit)}>
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700">
          {t("auth.currentPassword")}
          <RequiredMark />
        </label>
        <PasswordInput
          autoComplete="current-password"
          autoFocus
          {...register("current_password")}
        />
        {errors.current_password && (
          <p className="text-xs text-red-600">
            {errors.current_password.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700">
          {t("auth.newPassword")}
          <RequiredMark />
        </label>
        <PasswordInput
          autoComplete="new-password"
          {...register("new_password")}
        />
        {errors.new_password && (
          <p className="text-xs text-red-600">{errors.new_password.message}</p>
        )}
      </div>
      <Button className="w-full" type="submit" disabled={isSubmitting}>
        {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
        {t("auth.changePassword")}
      </Button>
    </form>
  );
}
