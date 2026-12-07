"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { RequiredMark } from "@/components/form/required-mark";
import { ApiError, apiMutation } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { homeForRole } from "@/lib/rbac";

const schema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

type LoginValues = z.infer<typeof schema>;

export function LoginForm() {
  const t = useTranslations();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(schema) });

  async function submit(values: LoginValues) {
    try {
      const user = await apiMutation<User>("/api/auth/login", "POST", values);
      if (user.must_change_password) {
        router.replace("/change-password");
      } else {
        router.replace(homeForRole(user.role_code));
      }
      router.refresh();
    } catch (error) {
      const apiError = error as ApiError;
      toast.error(t(`errors.${apiError.code}`));
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(submit)}>
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700" htmlFor="email">
          {t("auth.email")}
          <RequiredMark />
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          autoFocus
          placeholder={t("auth.emailPlaceholder")}
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email && (
          <p className="text-xs text-red-600">{errors.email.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <label
          className="text-sm font-semibold text-slate-700"
          htmlFor="password"
        >
          {t("auth.password")}
          <RequiredMark />
        </label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          {...register("password")}
        />
        {errors.password && (
          <p className="text-xs text-red-600">{errors.password.message}</p>
        )}
      </div>
      <Button className="w-full" type="submit" disabled={isSubmitting}>
        {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
        {t(isSubmitting ? "auth.signingIn" : "auth.signIn")}
      </Button>
    </form>
  );
}
