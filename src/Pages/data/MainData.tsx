import ExtraSection from "./sections/ExtraSection";
import ProductsSection from "./sections/ProductsSection";
import SalesSection from "./sections/SalesSection";
import TransactionsSection from "./sections/TransactionsSection";

/**
 * The data page reads the current year only. The yearly summary leads so the
 * headline figures are visible without scrolling; the charts behind them come
 * after, sales first, then the product breakdown and the cash register
 * transactions, sliced by tag.
 */
const MainData = () => {
  return (
    <div className="flex flex-col gap-10">
      <ExtraSection />
      <SalesSection />
      <ProductsSection />
      <TransactionsSection />
    </div>
  );
};
export default MainData;
