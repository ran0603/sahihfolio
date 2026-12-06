import { getProviders } from "src/lib/providers/actions";
import ProvidersContent from "./providers-content";

export default async function AdminProvidersPage() {
  const providers = await getProviders();

  return <ProvidersContent providers={providers} />;
}
