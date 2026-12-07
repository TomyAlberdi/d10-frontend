import { Package } from "lucide-react";
import BestSellingProducts from "../charts/BestSellingProducts";
import DataSection from "../components/DataSection";

const ProductsSection = () => {
  return (
    <DataSection
      title="Productos"
      description="Ranking de los productos más vendidos"
      icon={Package}
    >
      <BestSellingProducts />
    </DataSection>
  );
};
export default ProductsSection;
