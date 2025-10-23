import CategoryBar from "@/components/CategoryBar";
import BannerCarousel from "@/components/BannerCarousel";
import BoostJetSection from "@/components/BoostJetSection";
import MerchantGrid from "@/components/MerchantGrid";

const LocalDeals = () => {
  return (
    <div className="min-h-screen bg-background">
      <CategoryBar />
      <BannerCarousel />
      <BoostJetSection />
      <MerchantGrid />
    </div>
  );
};

export default LocalDeals;
