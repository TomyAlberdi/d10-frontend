import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCashRegisterContext } from "@/contexts/cashRegister/UseCashRegisterContext";
import type { TransactionTag } from "@/interfaces/CashRegisterInterfaces";
import { Check, List, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

/** Same limit as the backend. */
const MAX_NAME_LENGTH = 40;

/**
 * Creates, renames and deletes the tags put on cash register transactions.
 */
const TransactionTags = () => {
  const { tags, isLoadingTags, createTag, setPaginatedTagFilter } =
    useCashRegisterContext();
  const navigate = useNavigate();
  const [newName, setNewName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingTag, setDeletingTag] = useState<TransactionTag | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setIsCreating(true);
    try {
      await createTag(name);
      setNewName("");
    } catch {
      // Error already reported by the context; keep what was typed
    } finally {
      setIsCreating(false);
    }
  };

  const showTransactions = (tag: TransactionTag) => {
    setPaginatedTagFilter([tag.id]);
    navigate("/cash-register/transactions");
  };

  return (
    <div className="min-h-full flex items-center justify-center px-3 py-3 md:px-0 md:py-0">
      <Card className="w-full max-w-xl p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">Etiquetas</h1>
          <p className="text-sm text-muted-foreground">
            Agrupan las transacciones de caja. Cada transacción puede tener
            varias, y la lista de transacciones se puede filtrar por etiqueta.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nueva etiqueta"
            maxLength={MAX_NAME_LENGTH}
            disabled={isCreating}
            aria-label="Nombre de la nueva etiqueta"
          />
          <Button type="submit" disabled={!newName.trim() || isCreating}>
            <Plus />
            {isCreating ? "Creando…" : "Crear"}
          </Button>
        </form>

        <div className="divide-y rounded-md border">
          {isLoadingTags && tags.length === 0 && (
            <p className="p-4 text-center text-sm text-muted-foreground">
              Cargando etiquetas…
            </p>
          )}
          {!isLoadingTags && tags.length === 0 && (
            <p className="p-4 text-center text-sm text-muted-foreground">
              No hay etiquetas
            </p>
          )}
          {tags.map((tag) =>
            editingId === tag.id ? (
              <EditTagRow
                key={tag.id}
                tag={tag}
                onDone={() => setEditingId(null)}
              />
            ) : (
              <div key={tag.id} className="flex items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1 truncate font-medium">
                  {tag.name}
                </span>
                {tag.system && (
                  <Badge
                    variant="secondary"
                    title="Se asigna sola a los cobros de las ventas"
                  >
                    Ventas
                  </Badge>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => showTransactions(tag)}
                  aria-label={`Ver transacciones con ${tag.name}`}
                  title="Ver transacciones"
                >
                  <List className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setEditingId(tag.id)}
                  aria-label={`Renombrar ${tag.name}`}
                  title="Renombrar"
                >
                  <Pencil className="size-4" />
                </Button>
                {tag.system ? (
                  // Keeps the buttons in line with the other rows.
                  <span className="size-8 shrink-0" aria-hidden />
                ) : (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeletingTag(tag)}
                    aria-label={`Eliminar ${tag.name}`}
                    title="Eliminar"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            ),
          )}
        </div>
      </Card>

      <DeleteTagDialog
        tag={deletingTag}
        onClose={() => setDeletingTag(null)}
      />
    </div>
  );
};

const EditTagRow = ({
  tag,
  onDone,
}: {
  tag: TransactionTag;
  onDone: () => void;
}) => {
  const { updateTag } = useCashRegisterContext();
  const [name, setName] = useState(tag.name);
  const [isSaving, setIsSaving] = useState(false);
  const trimmed = name.trim();

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    if (trimmed === tag.name) {
      onDone();
      return;
    }
    setIsSaving(true);
    try {
      await updateTag(tag.id, trimmed);
      onDone();
    } catch {
      // Error already reported by the context; keep the row in edit mode
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="flex items-center gap-2 px-3 py-2">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onDone();
        }}
        maxLength={MAX_NAME_LENGTH}
        disabled={isSaving}
        autoFocus
        aria-label={`Nuevo nombre de ${tag.name}`}
        className="h-8"
      />
      <Button
        type="submit"
        size="icon-sm"
        disabled={!trimmed || isSaving}
        aria-label="Guardar"
        title="Guardar"
      >
        <Check className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onDone}
        disabled={isSaving}
        aria-label="Cancelar"
        title="Cancelar"
      >
        <X className="size-4" />
      </Button>
    </form>
  );
};

const DeleteTagDialog = ({
  tag,
  onClose,
}: {
  /** Tag being deleted; the dialog is open while this is not null. */
  tag: TransactionTag | null;
  onClose: () => void;
}) => {
  const { deleteTag } = useCashRegisterContext();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!tag) return;
    setIsDeleting(true);
    try {
      await deleteTag(tag.id);
      onClose();
    } catch {
      // Error already reported by the context; keep the dialog open
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={tag !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar etiqueta</AlertDialogTitle>
          <AlertDialogDescription>
            Se quitará «{tag?.name}» de todas las transacciones que la tengan.
            Las transacciones no se eliminan. Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Eliminando…" : "Eliminar etiqueta"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default TransactionTags;
