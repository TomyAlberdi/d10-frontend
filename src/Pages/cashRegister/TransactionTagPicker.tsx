import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { useCashRegisterContext } from "@/contexts/cashRegister/UseCashRegisterContext";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";

const normalize = (name: string) => name.trim().replace(/\s+/g, " ");
const lower = (name: string) => name.toLocaleLowerCase("es");

interface TransactionTagPickerProps {
  /** Ids of the selected tags. */
  value: string[];
  onChange: (tagIds: string[]) => void;
  disabled?: boolean;
}

/**
 * Picks any number of tags for a transaction. Typing a name no tag has offers
 * to create it, and the new tag is selected right away.
 */
const TransactionTagPicker = ({
  value,
  onChange,
  disabled = false,
}: TransactionTagPickerProps) => {
  const { tags, createTag } = useCashRegisterContext();
  const anchor = useComboboxAnchor();
  const [query, setQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const nameById = useMemo(
    () => new Map(tags.map((tag) => [tag.id, tag.name])),
    [tags],
  );
  const tagIds = useMemo(() => tags.map((tag) => tag.id), [tags]);

  const newName = normalize(query);
  const canCreate =
    newName !== "" && !tags.some((tag) => lower(tag.name) === lower(newName));
  const hasMatches = tags.some((tag) =>
    lower(tag.name).includes(lower(newName)),
  );

  const handleCreate = async () => {
    if (!canCreate || isCreating) return;
    setIsCreating(true);
    try {
      const created = await createTag(newName);
      onChange([...value, created.id]);
      setQuery("");
    } catch {
      // Error already reported by the context; keep what was typed
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Combobox
      multiple
      autoHighlight
      items={tagIds}
      value={value}
      onValueChange={(next, details) => {
        // With the list closed, Escape would clear every tag; let it close
        // the surrounding dialog instead, as it does elsewhere.
        if (details.reason === "escape-key") {
          details.allowPropagation();
          return;
        }
        onChange(next);
      }}
      inputValue={query}
      onInputValueChange={setQuery}
      itemToStringLabel={(id: string) => nameById.get(id) ?? ""}
      disabled={disabled}
    >
      <ComboboxChips ref={anchor}>
        <ComboboxValue>
          {(selected: string[]) => (
            <>
              {selected.map((id) => (
                <ComboboxChip key={id}>{nameById.get(id) ?? "…"}</ComboboxChip>
              ))}
              <ComboboxChipsInput
                placeholder={selected.length === 0 ? "Agregar etiquetas" : ""}
                onKeyDown={(e) => {
                  // Enter picks the highlighted tag; with none matching, it
                  // creates the typed one.
                  if (e.key === "Enter" && canCreate && !hasMatches) {
                    e.preventDefault();
                    handleCreate();
                  }
                }}
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      {/* The edit dialog is modal and this list is portaled out of it. The
          dialog blocks pointer events outside it, hence pointer-events-auto,
          and its scroll lock cancels wheel and touch scrolling outside it, so
          a list too long to fit could not be scrolled past its first tags.
          Stopping those events here keeps them from reaching the lock. */}
      <ComboboxContent
        anchor={anchor}
        className="pointer-events-auto"
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        {!canCreate && <ComboboxEmpty>No hay etiquetas</ComboboxEmpty>}
        <ComboboxList>
          {(id: string) => (
            <ComboboxItem key={id} value={id}>
              {nameById.get(id)}
            </ComboboxItem>
          )}
        </ComboboxList>
        {canCreate && (
          <div className="border-t p-1">
            <button
              type="button"
              // Keeps the focus in the input, so the list stays open.
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleCreate}
              disabled={isCreating}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
            >
              <Plus className="size-4" />
              {isCreating ? "Creando…" : `Crear etiqueta «${newName}»`}
            </button>
          </div>
        )}
      </ComboboxContent>
    </Combobox>
  );
};

export default TransactionTagPicker;
