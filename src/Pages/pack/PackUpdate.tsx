import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePackContext } from "@/contexts/pack/UsePackContext";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import PackForm from "./PackForm";
import { usePackWithProducts } from "./usePackWithProducts";

const PackUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { updatePack, deletePackById } = usePackContext();
  const { pack, products, isLoading } = usePackWithProducts(id);

  if (isLoading) {
    return (
      <div className="h-full w-full flex justify-center items-start px-3 md:px-0 pt-4">
        <Card className="w-full md:w-2/3 xl:max-w-4xl flex flex-col gap-6 p-4 sm:p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </Card>
      </div>
    );
  }

  if (!pack) {
    return (
      <div className="p-6 flex flex-col items-start gap-3">
        <p className="text-muted-foreground">Pack no encontrado</p>
        <Button variant="outline" onClick={() => navigate("/product/packs")}>
          Volver a packs
        </Button>
      </div>
    );
  }

  return (
    <PackForm
      key={pack.id}
      title="Editar pack"
      submitLabel="Guardar cambios"
      pack={pack}
      products={products}
      onSubmit={async (dto) => {
        try {
          await updatePack(pack.id, dto);
        } catch (error) {
          toast.error("Error al actualizar el pack");
          throw error;
        }
        toast.success("Pack actualizado");
        navigate("/product/packs");
      }}
      onDelete={async () => {
        if (!window.confirm(`¿Eliminar el pack “${pack.name}”?`)) return;
        try {
          await deletePackById(pack.id);
        } catch (error) {
          toast.error("Error al eliminar el pack");
          throw error;
        }
        toast.success("Pack eliminado");
        navigate("/product/packs");
      }}
    />
  );
};

export default PackUpdate;
