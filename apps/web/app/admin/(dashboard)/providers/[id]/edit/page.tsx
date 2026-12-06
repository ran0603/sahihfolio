import { Building } from "lucide-react";
import { findProvider } from "@/lib/providers/actions";
import Link from "next/link";
import { Suspense } from "react";
import ProviderEditLoadingPage from "./provider-edit-loading-page";
import ProviderEditContent from "./provider-edit-content";
import { db } from "@sahihfolio/database";
import { countries } from "@sahihfolio/database";

export default async function EditProviderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const provider = await findProvider(id);

  if (!provider) {
    return (
      <div data-m="notfound" className="state-c">
        <div className="big">
          <Building className="ic" width={30} height={30} />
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

  // Fetch available countries for the country checkboxes
  const availableCountries = await db
    .select({
      code: countries.code,
      name: countries.name,
      status: countries.status,
    })
    .from(countries)
    .orderBy(countries.name);

  return (
    <Suspense fallback={<ProviderEditLoadingPage />}>
      <ProviderEditContent
        provider={provider}
        availableCountries={availableCountries}
      />
    </Suspense>
  );
}
