import { Badge } from "@/components/ui/badge";
import { useCashRegisterContext } from "@/contexts/cashRegister/UseCashRegisterContext";

/**
 * A transaction's tags, by name. Nothing is rendered when it has none; ids of
 * tags not loaded (yet) are skipped.
 */
const TransactionTagList = ({ tagIds }: { tagIds?: string[] }) => {
  const { tags } = useCashRegisterContext();
  if (!tagIds || tagIds.length === 0) return null;

  const nameById = new Map(tags.map((tag) => [tag.id, tag.name]));
  const names = tagIds
    .map((id) => ({ id, name: nameById.get(id) }))
    .filter((tag): tag is { id: string; name: string } => !!tag.name);
  if (names.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1">
      {names.map(({ id, name }) => (
        <Badge key={id} variant="outline" className="bg-background/70">
          {name}
        </Badge>
      ))}
    </div>
  );
};

export default TransactionTagList;
