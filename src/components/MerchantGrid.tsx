import MerchantCard from "./MerchantCard";

const merchants = [
  {
    id: 1,
    name: "Pizza Palace",
    offer: "20% OFF Apparel",
    logo: "/placeholder.svg",
    daysLeft: 8,
    inStore: true,
  },
  {
    id: 2,
    name: "Gym Pro",
    offer: "15% OFF",
    logo: "/placeholder.svg",
    daysLeft: 3,
  },
  {
    id: 3,
    name: "Coffee Corner",
    offer: "Free Coffee",
    logo: "/placeholder.svg",
    daysLeft: 10,
    inStore: true,
  },
  {
    id: 4,
    name: "Beauty Bliss",
    offer: "25% OFF",
    logo: "/placeholder.svg",
    daysLeft: 14,
  },
  {
    id: 5,
    name: "Tech Repair",
    offer: "10% OFF Services",
    logo: "/placeholder.svg",
    inStore: true,
  },
  {
    id: 6,
    name: "Smoothie Bar",
    offer: "2 for 1",
    logo: "/placeholder.svg",
    daysLeft: 7,
    inStore: true,
  },
  {
    id: 7,
    name: "Fashion Forward",
    offer: "30% OFF",
    logo: "/placeholder.svg",
    daysLeft: 5,
  },
  {
    id: 8,
    name: "Student Supplies",
    offer: "20% OFF",
    logo: "/placeholder.svg",
    daysLeft: 20,
    inStore: true,
  },
];

const MerchantGrid = () => {
  return (
    <div className="px-4 py-6">
      <h2 className="text-2xl font-bold mb-4">All Local Deals</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {merchants.map((merchant) => (
          <MerchantCard key={merchant.id} {...merchant} />
        ))}
      </div>
    </div>
  );
};

export default MerchantGrid;
