import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDataContext } from "@/contexts/data/UseDataContext";
import type {
  BestSellingProductDTO,
  DataPeriod,
  SortByEnum,
} from "@/interfaces/DataInterfaces";
import { formatPrice } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PeriodSelect from "../components/PeriodSelect";
import { formatPeriod } from "../components/format";

const SORT_BY_LABELS: Partial<Record<SortByEnum, string>> = {
  GROSS_INCOME: "Ingresos Brutos",
  NET_INCOME: "Ingresos Netos",
  UNITS_SOLD: "Unidades Vendidas",
};

const BestSellingProducts = () => {
  const navigate = useNavigate();
  const { getBestSellingProducts } = useDataContext();
  const [products, setProducts] = useState<BestSellingProductDTO[] | null>(
    null,
  );
  const [period, setPeriod] = useState<DataPeriod>(() => ({
    kind: "MONTH",
    month: new Date().getMonth() + 1,
  }));
  const [sortBy, setSortBy] = useState<SortByEnum>("GROSS_INCOME");

  // Back to the skeleton while the new ranking loads.
  const changePeriod = (next: DataPeriod) => {
    setProducts(null);
    setPeriod(next);
  };
  const changeSortBy = (next: SortByEnum) => {
    setProducts(null);
    setSortBy(next);
  };

  useEffect(() => {
    let ignore = false;
    getBestSellingProducts(period, sortBy).then((data) => {
      if (!ignore) setProducts(data);
    });
    return () => {
      ignore = true;
    };
  }, [getBestSellingProducts, period, sortBy]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Productos Más Vendidos</CardTitle>
        <CardDescription>
          Top 15 · {formatPeriod(period)} · por{" "}
          {SORT_BY_LABELS[sortBy]?.toLowerCase()}
        </CardDescription>
        <CardAction className="flex flex-wrap justify-end gap-2">
          <PeriodSelect value={period} onChange={changePeriod} />
          <Select
            value={sortBy}
            onValueChange={(v) => changeSortBy(v as SortByEnum)}
          >
            <SelectTrigger size="sm" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORT_BY_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-3">
        {products === null ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            No hay ventas en este período.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Código</TableHead>
                <TableHead className="w-1/3">Nombre</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Ingresos Brutos</TableHead>
                <TableHead className="text-right">Ingresos Netos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product, index) => (
                <TableRow
                  key={product.product.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/product/${product.product.id}`)}
                >
                  <TableCell className="text-muted-foreground tabular-nums">
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <Badge variant={"secondary"}>{product.product.code}</Badge>
                  </TableCell>
                  <TableCell>{product.product.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {product.totalSurface.toFixed(2)}{" "}
                    {product.product.measureType}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    $ {formatPrice(product.totalIncome)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {product.netIncome !== null
                      ? `$ ${formatPrice(product.netIncome)}`
                      : "N/A"}
                    {product.costBasisEstimated && product.netIncome !== null && (
                      <span
                        className="text-muted-foreground ml-1"
                        title="Estimado con el costo actual"
                      >
                        *
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
export default BestSellingProducts;
