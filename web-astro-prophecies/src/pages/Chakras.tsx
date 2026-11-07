import { useLocation } from "react-router-dom";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { ChakraColumns } from "@/components/layout/ChakraMenu";
import { CHAKRAS, chakraLabel } from "@/data/chakras";

export function ChakrasHub() {
  const slug = useLocation().hash.replace("#", "");
  const picked = CHAKRAS.find((c) => c.slug === slug);
  return (
    <PageShell title="Chakras">
      <PageHeader
        title="Chakras"
        subtitle="Twenty-nine classical jyotish and vastu chakras — not the seven yoga centres. Ten open a drawn chart in Jyotish Studio. The other nineteen are named here and not drawn."
        crumbs={[{ label: "Free Tools", to: "/calculators" }]}
      />
      <Container className="py-8">
        <div className="card-cream p-3 sm:p-5">
          <ChakraColumns className="max-h-none" />
        </div>
        {picked && !picked.studio && (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-plum/75">
            {chakraLabel(picked)} is listed here and not drawn. Its classical figure is not settled enough to invent one.
          </p>
        )}
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-plum/60">
          A drawn chakra opens in Jyotish Studio. Enter a birth and the figure is calculated in your browser. Rising-related houses stay withheld when the birth time is unknown.
        </p>
      </Container>
    </PageShell>
  );
}
