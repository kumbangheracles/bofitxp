import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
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
import { useActivate, useResendActivation } from "@/features/auth/useAuth";
import { getErrorMessage } from "@/libs/axios";

export default function Activation() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [activationCode, setActivationCode] = useState("");
  const activate = useActivate();
  const resend = useResendActivation();
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activate account</CardTitle>
        <CardDescription>Enter the code we sent to your email.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            activate.mutate(
              { email, activationCode },
              { onSuccess: () => navigate("/login") },
            );
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">Activation code</Label>
            <Input
              id="code"
              required
              value={activationCode}
              onChange={(e) => setActivationCode(e.target.value)}
            />
          </div>
          {activate.isError && (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(activate.error, "Activation failed.")}
            </p>
          )}
          {resend.isSuccess && (
            <p className="text-sm text-muted-foreground">
              New code sent. Check your email.
            </p>
          )}
          {resend.isError && (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(resend.error, "Couldn't resend code.")}
            </p>
          )}
          <Button
            type="submit"
            className="w-full"
            disabled={activate.isPending}
          >
            {activate.isPending ? "Activating…" : "Activate"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={!email || resend.isPending}
            onClick={() => resend.mutate(email)}
          >
            Resend code
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            <Link to="/login" className="text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
