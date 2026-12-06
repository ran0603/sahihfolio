import { db, countries, providers } from "@sahihfolio/database";
import ProviderNewContent from "./provider-new-content";

export default async function NewProviderPage() {
  const [availableCountries, existingProviders] = await Promise.all([
    db
      .select({
        code: countries.code,
        name: countries.name,
        status: countries.status,
      })
      .from(countries)
      .orderBy(countries.name),
    db
      .select({
        id: providers.id,
        name: providers.name,
        slug: providers.slug,
      })
      .from(providers),
  ]);

  return (
    <ProviderNewContent
      availableCountries={availableCountries}
      existingProviders={existingProviders}
    />
  );
}
