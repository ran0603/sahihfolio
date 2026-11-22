import { Globe } from "lucide-react";
import { findProvider } from "@/lib/providers/actions";
import Link from "next/link";
import { Suspense } from "react";
import ProviderEditLoadingPage from "./provider-edit-loading-page";
import ProviderEditContent from "./provider-edit-content";
import type { Provider } from "@sahihfolio/shared";

export default async function EditProviderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const provider = await findProvider(id);
  console.log(provider);

  if (!provider) {
    return (
      <div data-m="notfound" className="state-c">
        <div className="big">
          <Globe className="ic" width={30} height={30} />
        </div>
        <h1 tabIndex={-1}>Provider not found</h1>
        <p>It may have been removed, or the link is wrong.</p>
        <div className="btn-row">
          <Link
            href="/admin/providers"
            className="btn btn-primary"
            data-act="navto"
            data-n="Providers"
          >
            Back to Providers
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<ProviderEditLoadingPage />}>
      <ProviderEditContent provider={provider as Provider} />
    </Suspense>
  );
}
