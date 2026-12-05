"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api, apiMutation } from "@/lib/api/client";
import type { RoleCode, User } from "@/lib/api/types";

export type CreateUserValues = {
  email: string;
  first_name: string;
  last_name: string;
  role_code: RoleCode;
  temporary_password: string;
};

const initialForm: CreateUserValues = {
  email: "",
  first_name: "",
  last_name: "",
  role_code: "doctor",
  temporary_password: "",
};

export function useUsers() {
  const queryClient = useQueryClient();
  const [role, setRole] = useState("all");
  const [form, setForm] = useState<CreateUserValues>(initialForm);
  const usersQuery = useQuery({
    queryKey: ["users", role],
    queryFn: () =>
      api<User[]>(
        `/api/users?active_only=false&limit=200${
          role === "all" ? "" : `&role_code=${role}`
        }`,
      ),
  });
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["users"] });
  const createMutation = useMutation({
    mutationFn: () => apiMutation("/api/users", "POST", form),
    onSuccess: invalidate,
  });
  const deactivateMutation = useMutation({
    mutationFn: (userId: string) =>
      apiMutation(`/api/users/${userId}/deactivate`, "POST"),
    onSuccess: invalidate,
  });
  const resetMutation = useMutation({
    mutationFn: ({
      userId,
      password,
    }: {
      userId: string;
      password: string;
    }) =>
      apiMutation(`/api/users/${userId}/reset-password`, "POST", {
        temporary_password: password,
      }),
    onSuccess: invalidate,
  });

  return {
    users: usersQuery.data ?? [],
    isLoading: usersQuery.isLoading,
    role,
    setRole,
    form,
    setForm,
    resetForm: () => setForm(initialForm),
    createMutation,
    deactivateMutation,
    resetMutation,
  };
}
