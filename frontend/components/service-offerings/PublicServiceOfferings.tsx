import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { callApi, describeApiFailure } from "@/lib/api-client";
import { formatDuration, formatPrice, type ServiceOffering } from "@/lib/service-offerings";

/** Prestations et tarifs réglés par l'administrateur. À placer dans <Suspense>. */
export default async function PublicServiceOfferings() {
  const serviceOfferings = await callApi<ServiceOffering[]>("GET", "/service-offerings");
  if (!serviceOfferings.isSuccess) return <Message type="alerte">{describeApiFailure(serviceOfferings)}</Message>;
  if (serviceOfferings.data.length === 0) return <Vide>Aucune prestation pour le moment.</Vide>;
  return (
    <div className="cards cards-3">
      {serviceOfferings.data.map(({ id, title, durationInMinutes, priceInCents, description }) => (
        <div key={id} className="card">
          <h3>{title}</h3>
          <div className="price">{formatPrice(priceInCents)}</div>
          <p>{formatDuration(durationInMinutes)}{description && ` — ${description}`}</p>
        </div>
      ))}
    </div>
  );
}
