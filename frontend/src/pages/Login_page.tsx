import LoginForm from "@/components/auth/LoginForm";
import useSEO from "@/hooks/useSEO";

const Login_page = () => {
  useSEO({
    title: "Sign In",
    description: "Sign in or create your Adventurer account to explore treks, guides, and community trails.",
    noindex: true,
  });

  return <LoginForm />;
};

export default Login_page;
