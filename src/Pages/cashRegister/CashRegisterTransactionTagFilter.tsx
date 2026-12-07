import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCashRegisterContext } from "@/contexts/cashRegister/UseCashRegisterContext";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

interface CashRegisterTransactionTagFilterProps {
  /** Ids of the selected tags; empty shows every transaction. */
  value: string[];
  onChange: (tagIds: string[]) => void;
  /** Heading of the menu, saying how the ticked tags combine. */
  hint?: string;
  className?: string;
}

/**
 * Filters the transactions by any number of tags: by default a transaction is
 * shown if it has any of the selected ones. The menu stays open while ticking
 * tags.
 */
const CashRegisterTransactionTagFilter = ({
  value,
  onChange,
  hint = "Con alguna de estas etiquetas",
  className,
}: CashRegisterTransactionTagFilterProps) => {
  const { tags } = useCashRegisterContext();
  const selected = tags.filter((tag) => value.includes(tag.id));
  const label =
    selected.length === 0
      ? "Todas las etiquetas"
      : selected.length === 1
        ? selected[0].name
        : `${selected.length} etiquetas`;

  const toggle = (tagId: string, checked: boolean) =>
    onChange(
      checked ? [...value, tagId] : value.filter((id) => id !== tagId),
    );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Filtrar por etiquetas"
          title={selected.map((tag) => tag.name).join(", ") || undefined}
          className={cn(
            "border-input dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full md:w-48 items-center justify-between gap-1.5 rounded-md border bg-transparent py-2 pr-2 pl-2.5 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:ring-3",
            selected.length === 0 && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
          {hint}
        </DropdownMenuLabel>
        {tags.length === 0 && (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">
            No hay etiquetas
          </p>
        )}
        {tags.map((tag) => (
          <DropdownMenuCheckboxItem
            key={tag.id}
            checked={value.includes(tag.id)}
            onCheckedChange={(checked) => toggle(tag.id, checked === true)}
            // Keeps the menu open to tick several tags.
            onSelect={(e) => e.preventDefault()}
          >
            {tag.name}
          </DropdownMenuCheckboxItem>
        ))}
        {value.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onChange([])}>
              Quitar filtro
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default CashRegisterTransactionTagFilter;
