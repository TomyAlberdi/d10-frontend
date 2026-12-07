import { usePackContext } from "@/contexts/pack/UsePackContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import PackForm from "./PackForm";

const PackCreate = () => {
  const navigate = useNavigate();
  const { createPack } = usePackContext();

  return (
    <PackForm
      title="Nuevo pack"
      submitLabel="Crear pack"
      onSubmit={async (dto) => {
        try {
          await createPack(dto);
        } catch (error) {
          toast.error("Error al crear el pack");
          throw error;
        }
        toast.success("Pack creado");
        navigate("/product/packs");
      }}
    />
  );
};

export default PackCreate;
