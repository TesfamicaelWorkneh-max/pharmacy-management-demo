
import { useEffect, useState } from "react";

const RXNORM_API = "https://rxnav.nlm.nih.gov/REST";

export function useMedicineCatalog(searchTerm, enabled = true) {
  const [medicines, setMedicines] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const term = searchTerm?.trim();

    if (!enabled || !term || term.length < 2) {
      setMedicines([]);
      setIsLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    const searchMedicines = async () => {
      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          term,
          maxEntries: "8",
        });

        const response = await fetch(
          `${RXNORM_API}/approximateTerm.json?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Medicine catalog is temporarily unavailable.");
        }

        const result = await response.json();

        const candidates =
          result?.approximateGroup?.candidate ?? [];

        const normalizedCandidates = (
          Array.isArray(candidates) ? candidates : [candidates]
        )
          .filter(
            (item) =>
              item?.rxcui &&
              item?.name &&
              item?.source === "RXNORM"
          )
          .map((item) => ({
            id: String(item.rxcui),
            name: String(item.name).trim(),
            score: Number(item.score) || 0,
            source: "RxNorm",
          }))
          .filter(
            (item, index, items) =>
              items.findIndex(
                (candidate) =>
                  candidate.id === item.id
              ) === index
          )
          .slice(0, 6);

        if (!controller.signal.aborted) {
          setMedicines(normalizedCandidates);
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setMedicines([]);
          setError(requestError.message || "Unable to search the medicine catalog.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    searchMedicines();

    return () => controller.abort();
  }, [searchTerm, enabled]);

  return {
    medicines,
    isLoading,
    error,
  };
}
