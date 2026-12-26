import { useAuth } from "@/providers/AuthProvider";
import { Redirect } from "../router";

export default function Index() {
  const { session } = useAuth() as any;
  return <Redirect href={session ? "/(user)/(tabs)/" : "/sign-in"} />;
}
