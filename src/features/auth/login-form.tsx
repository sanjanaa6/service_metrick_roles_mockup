import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { useForm } from "react-hook-form";
import { loginInputSchema } from "@/lib/auth-types";
import type z from "zod";
import { useLogin, useLogout } from "@/lib/protected-routes";
import { toast } from "sonner";
import { paths } from "@/config/paths";

//redux
import { useDispatch } from "react-redux";
import type { AppDispatch } from "@/store/store";
import { fetchCurrentUser } from "@/store/userSlice";

type LoginFormProps = {
  onSuccess: () => void;
};

const LoginForm = ({ onSuccess }: LoginFormProps) => {
  const navigate = useNavigate();
  const login = useLogin();
  const logout = useLogout();
  const dispatch = useDispatch<AppDispatch>();

  const form = useForm<z.infer<typeof loginInputSchema>>({
    resolver: zodResolver(loginInputSchema),
    defaultValues: {
      email: "sanjana@gmail.com",
      password: "sanjana_singh@6",
    },
  });

  async function handleSubmit(data: z.infer<typeof loginInputSchema>) {
    const response = await login.mutateAsync(data);
    if (response.error) {
      toast("Error Logging In", {
        description: "Invalid Email or Password",
      });
      return;
    }

    try {
      // Firebase proves identity; the backend profile proves application access.
      await dispatch(fetchCurrentUser()).unwrap();
      onSuccess();
    } catch {
      // Do not leave a Firebase-authenticated session behind when app access fails.
      try {
        await logout.mutateAsync();
      } catch {
        // The route gate remains closed even if Firebase cannot complete sign-out.
      }
      toast.error("Unable to sign in", {
        description:
          "Your account could not be authorized. Please contact an administrator.",
      });
    }
  }

  return (
    <div className="space-y-6 relative">
      {/* Container Card */}
      <div className="bg-white dark:bg-card rounded-xl border border-border shadow-sm p-6 space-y-6 animate-slide-up">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6 w-full"
          >
            {/* Email */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-medium">Email Address</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="name@example.com"
                      className="h-11 text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Password */}
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between mb-1">
                    <FormLabel className="font-medium">Password</FormLabel>

                    <Button
                      variant="link"
                      type="button"
                      className="p-0 text-xs text-muted-foreground hover:text-primary"
                      onClick={() =>
                        navigate(paths.auth.passwordReset.getHref())
                      }
                    >
                      Forgot Password?
                    </Button>
                  </div>

                  <FormControl>
                    <PasswordInput
                      placeholder="••••••••"
                      className="h-11 text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Login Button */}
            <Button
              type="submit"
              fullWidth
              loading={login.isPending || form.formState.isSubmitting}
              className="h-11 text-base font-medium"
            >
              Sign in
            </Button>

            <div className="grid grid-cols-3 gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  form.setValue("email", "sanjana@gmail.com");
                  form.setValue("password", "sanjana_singh@6");
                }}
              >
                SuperAdmin
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  form.setValue("email", "kavya@nanditoyota.com");
                  form.setValue("password", "sanjana_singh@6");
                }}
              >
                Accounts Exec
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  form.setValue("email", "aravind.tl@nanditoyota.com");
                  form.setValue("password", "sanjana_singh@6");
                }}
              >
                Team Lead (TL)
              </Button>
            </div>
          </form>
        </Form>
      </div>

      {/* Terms */}
      <p className="text-center text-xs text-muted-foreground px-8">
        By signing in, you agree to our{" "}
        <Link
          to="#"
          className="underline underline-offset-4 hover:text-foreground transition"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          to="#"
          className="underline underline-offset-4 hover:text-foreground transition"
        >
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
};

export default LoginForm;
