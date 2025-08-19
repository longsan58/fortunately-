"use client";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useState, FormEvent } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { Loader2 } from "lucide-react";

export function AuthForm() {
  const { signIn } = useAuthActions();
  const performPostSignUpActions = useMutation(api.users.performPostSignUpActions);

  const [flow, setFlow] = useState<"signIn" | "signUp">("signIn");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const name = formData.get("name") as string;

    try {
      await signIn("password", formData);
      
      // If sign-up is successful, proceed with post-signup actions
      if (flow === "signUp") {
        await performPostSignUpActions({ name });
        toast.success("Account created successfully! Welcome!");
      } else {
        toast.success("Signed in successfully!");
      }
    } catch (error: any) {
      console.error(error);
      let toastTitle = "An error occurred.";
      if (error.message.includes("User already exists")) {
        toastTitle = "This email is already in use. Try signing in.";
        setFlow("signIn");
      } else if (error.message.includes("Invalid password")) {
        toastTitle = "Invalid credentials. Please try again.";
      } else if (flow === "signIn") {
        toastTitle = "Could not sign in. Do you need to sign up?";
      } else {
        toastTitle = "Could not sign up. Please try again.";
      }
      toast.error(toastTitle);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        {flow === "signUp" && (
          <input
            className="auth-input-field"
            type="text"
            name="name"
            placeholder="Full Name"
            required
            disabled={submitting}
          />
        )}
        <input
          className="auth-input-field"
          type="email"
          name="email"
          placeholder="Email"
          required
          disabled={submitting}
        />
        <input
          className="auth-input-field"
          type="password"
          name="password"
          placeholder="Password"
          required
          disabled={submitting}
        />
        <input type="hidden" name="flow" value={flow} />
        <button className="auth-button" type="submit" disabled={submitting}>
          {submitting ? (
            <div className="flex items-center justify-center">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              <span>Please wait...</span>
            </div>
          ) : (
            <span>{flow === "signIn" ? "Sign in" : "Sign up"}</span>
          )}
        </button>
        <div className="text-center text-sm text-gray-400">
          <span>
            {flow === "signIn"
              ? "Don't have an account? "
              : "Already have an account? "}
          </span>
          <button
            type="button"
            className="text-purple-400 hover:text-purple-300 hover:underline font-medium"
            onClick={() => setFlow(flow === "signIn" ? "signUp" : "signIn")}
            disabled={submitting}
          >
            {flow === "signIn" ? "Sign up" : "Sign in"}
          </button>
        </div>
      </form>
      <div className="flex items-center my-4">
        <hr className="w-full border-gray-600" />
        <span className="px-2 text-gray-400 text-sm">OR</span>
        <hr className="w-full border-gray-600" />
      </div>
      <button 
        className="auth-button bg-gray-700 hover:bg-gray-600" 
        onClick={() => signIn("anonymous")}
        disabled={submitting}
      >
        Continue Anonymously
      </button>
    </div>
  );
}
