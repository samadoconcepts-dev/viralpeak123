import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Lock, User, ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgot, setIsForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { user } = useAuth();

  const redirect = searchParams.get("redirect") || "/dashboard";
  const ref = searchParams.get("ref");

  useEffect(() => {
    if (user) navigate(redirect, { replace: true });
  }, [user, navigate, redirect]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !isForgot && !acceptedPolicies) {
      toast({ title: "Please accept the policies", description: "You must agree to the Terms of Service and Privacy Policy to create an account.", variant: "destructive" });
      return;
    }
    setLoading(true);

    try {
      if (isForgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast({ title: "Check your email", description: "We sent you a password reset link." });
        setIsForgot(false);
      } else if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate(redirect);
      } else {
        const metadata: Record<string, string> = { display_name: displayName };
        if (ref) metadata.referred_by = ref;

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: metadata,
          },
        });
        if (error) throw error;
        toast({ title: "Account created!", description: "Check your email to confirm your account." });
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="flex justify-center mb-8">
          <a href="/" className="flex items-center" aria-label="ViralPeak home">
            <Logo className="h-10 sm:h-12 w-auto" />
          </a>
        </div>

        <Card className="shadow-elevated border-border/60">
          <CardHeader className="text-center pb-4">
            <CardTitle className="font-heading text-xl">
              {isForgot ? "Reset Password" : isLogin ? "Welcome back" : "Create account"}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {isForgot
                ? "Enter your email to receive a reset link"
                : isLogin
                ? "Sign in to access your dashboard"
                : "Get started with ViralPeak today"}
            </p>
            {ref && !isLogin && (
              <p className="text-xs text-primary font-medium mt-1">🎉 You were referred! You'll get a bonus after signup.</p>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              {!isLogin && !isForgot && (
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Display name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="pl-10 h-11"
                    required
                  />
                </div>
              )}
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11"
                  required
                />
              </div>
              {!isForgot && (
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-11"
                    required
                    minLength={6}
                  />
                </div>
              )}
              {!isLogin && !isForgot && (
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="accept-policies"
                    checked={acceptedPolicies}
                    onCheckedChange={(checked) => setAcceptedPolicies(checked === true)}
                    required
                    aria-label="I agree to the Terms of Service and Privacy Policy"
                    className="mt-0.5"
                  />
                  <div className="min-w-0 text-sm leading-5 text-muted-foreground">
                    <span>I agree to the </span>
                    <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>
                    <span> and </span>
                    <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
                    <span>.</span>
                  </div>
                </div>
              )}
              <Button type="submit" className="w-full h-11 rounded-lg font-semibold" disabled={loading}>
                {loading
                  ? "Please wait..."
                  : isForgot
                  ? "Send Reset Link"
                  : isLogin
                  ? "Sign In"
                  : "Create Account"}
              </Button>
            </form>

            <div className="mt-5 space-y-2 text-center">
              {!isForgot && (
                <button
                  onClick={() => setIsForgot(true)}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Forgot password?
                </button>
              )}
              <p className="text-sm text-muted-foreground">
                {isForgot ? (
                  <button onClick={() => setIsForgot(false)} className="text-primary hover:underline font-medium">
                    Back to sign in
                  </button>
                ) : isLogin ? (
                  <>
                    Don't have an account?{" "}
                    <button onClick={() => { setAcceptedPolicies(false); setIsLogin(false); }} className="text-primary hover:underline font-medium">
                      Sign up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <button onClick={() => { setAcceptedPolicies(false); setIsLogin(true); }} className="text-primary hover:underline font-medium">
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          <a href="/" className="hover:text-foreground transition-colors inline-flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" /> Back to home
          </a>
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
