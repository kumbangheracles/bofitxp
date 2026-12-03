import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import axios from "axios";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLogin } from "@/features/auth/useAuth";
import { getErrorMessage } from "@/libs/axios";
import { getDeviceInfo } from "@/helpers/deviceInfo";

export default function Login() {
  const [form, setForm] = useState({
    email: "ahmadherkaltaqyudin@gmail.com",
    password: "password123",
    deviceInfo: getDeviceInfo(),
  });
  const login = useLogin();
  const navigate = useNavigate();
  const from =
    (useLocation().state as { from?: { pathname: string } } | null)?.from
      ?.pathname ?? "/";
  // Backend returns 403 when the account isn't verified yet
  const needsActivation =
    axios.isAxiosError(login.error) && login.error.response?.status === 403;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Use your admin account to continue.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            login.mutate(form, {
              onSuccess: () => navigate(from, { replace: true }),
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          {login.isError && (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(login.error, "Sign in failed.")}{" "}
              {needsActivation && (
                <Link
                  to={`/activation?email=${encodeURIComponent(form.email)}`}
                  className="underline"
                >
                  Activate account
                </Link>
              )}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? "Signing in…" : "Sign in"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            No account?{" "}
            <Link to="/register" className="text-primary hover:underline">
              Create one
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
