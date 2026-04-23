"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createUserAction, type CreateUserState } from "../actions";

export function UserForm() {
  const [state, formAction, pending] = useActionState<
    CreateUserState,
    FormData
  >(createUserAction, null);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="full_name">Nombre completo</Label>
        <Input
          id="full_name"
          name="full_name"
          required
          minLength={2}
          placeholder="Ej: Ana Pérez"
          autoComplete="name"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          required
          placeholder="usuario@alcon.bo"
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="role">Rol</Label>
        <select
          id="role"
          name="role"
          required
          defaultValue="vendedor"
          className="flex h-12 rounded-xl border border-border bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
        >
          <option value="vendedor">Vendedor</option>
          <option value="admin">Admin</option>
        </select>
        <p className="text-xs text-muted-foreground">
          Los vendedores pueden crear y editar sus propios pedidos. Los admin
          tienen acceso total.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Contraseña inicial</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Mínimo 6 caracteres"
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={
              showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
            }
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          El nuevo usuario podrá cambiarla después. Compartila por un canal
          seguro.
        </p>
      </div>

      {state?.error ? (
        <p role="alert" className="text-sm text-[var(--status-cancelado)]">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creando…" : "Crear usuario"}
      </Button>
    </form>
  );
}
