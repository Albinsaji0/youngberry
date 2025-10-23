import CategoryBar from "@/components/CategoryBar";
import BannerCarousel from "@/components/BannerCarousel";
import MerchantCard from "@/components/MerchantCard";

const brandDeals = [
  {
    id: 1,
    name: "Nike",
    offer: "30% OFF",
    logo: "/placeholder.svg",
    daysLeft: 15,
    isBoosted: true,
  },
  {
    id: 2,
    name: "ASOS",
    offer: "20% OFF Everything",
    logo: "/placeholder.svg",
    daysLeft: 10,
  },
  {
    id: 3,
    name: "Starbucks",
    offer: "Free Drink",
    logo: "/placeholder.svg",
    daysLeft: 5,
    isBoosted: true,
  },
  {
    id: 4,
    name: "Apple Music",
    offer: "50% OFF Student",
    logo: "/placeholder.svg",
    daysLeft: 30,
  },
  {
    id: 5,
    name: "Spotify",
    offer: "Premium Student",
    logo: "/placeholder.svg",
    isBoosted: true,
  },
  {
    id: 6,
    name: "Amazon Prime",
    offer: "6 Months Free",
    logo: "/placeholder.svg",
    daysLeft: 60,
  },
];

const BrandDeals = () => {
  return (
    <div className="min-h-screen bg-background">
      <CategoryBar />
      <BannerCarousel />
      <div className="px-4 py-6">
        <h2 className="text-2xl font-bold mb-4">Brand Deals</h2>
        <p className="text-muted-foreground mb-6">
          Exclusive discounts from your favorite global brands
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {brandDeals.map((brand) => (
            <MerchantCard key={brand.id} {...brand} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default BrandDeals;
