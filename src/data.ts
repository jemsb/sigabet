import { MeatDishId, DishDetails } from "./types";

export const DISHES_METADATA: Record<MeatDishId, DishDetails> = {
  [MeatDishId.Tire]: {
    id: MeatDishId.Tire,
    nameAm: "ጥሬ ሥጋ (Tire)",
    nameEn: "Tire Siga (Raw Beef)",
    pricePerKilo: 1400,
    category: "Raw",
    iconName: "beef-raw"
  },
  [MeatDishId.TibisInat]: {
    id: MeatDishId.TibisInat,
    nameAm: "ጥብስ በራሱ (Tibis)",
    nameEn: "Tibs in its Own Fat",
    pricePerKilo: 1500,
    category: "Grilled",
    iconName: "flame"
  },
  [MeatDishId.TibisKey]: {
    id: MeatDishId.TibisKey,
    nameAm: "ጥብስ በቀይ (Key Tibs)",
    nameEn: "Spicy Red Pepper Tibs",
    pricePerKilo: 1400,
    category: "StirFried",
    iconName: "spice"
  },
  [MeatDishId.Slash]: {
    id: MeatDishId.Slash,
    nameAm: "ስላሽ (Slash)",
    nameEn: "Slash Rib Ribbon Beef",
    pricePerKilo: 1300,
    category: "Raw",
    iconName: "ribbon"
  },
  [MeatDishId.GoredGored]: {
    id: MeatDishId.GoredGored,
    nameAm: "ጎረድ ጎረድ (Gored Gored)",
    nameEn: "Spiced Raw Beef Cubes",
    pricePerKilo: 1500,
    category: "Raw",
    iconName: "cubes"
  },
  [MeatDishId.Shekla]: {
    id: MeatDishId.Shekla,
    nameAm: "ሸክላ ጥብስ (Shekla)",
    nameEn: "Sizzling Claypot Tibs",
    pricePerKilo: 1600,
    category: "Grilled",
    iconName: "clay"
  }
};

export const MOCK_ORDERS: any[] = [
  {
    orderId: 101,
    orderNumber: 12,
    timestamp: "2026-05-24T10:30:00Z",
    items: [
      {
        dishId: MeatDishId.Shekla,
        weight: "0.50 Kilo",
        heat: "Medium (መካከለኛ)",
        extraInjera: true,
        extraKocho: false,
        customRequests: "Extra garlic and crisp onions"
      },
      {
        dishId: MeatDishId.Tire,
        weight: "0.25 Kilo",
        heat: "Spicy (በጣም የሚለበልብ)",
        extraInjera: false,
        extraKocho: true,
        customRequests: "Serve with extra Senafich"
      }
    ],
    totalPrice: 1150,
    status: "Paid & Completed (የተጠናቀቀ)",
    notes: "VIP table near the garden."
  },
  {
    orderId: 102,
    orderNumber: 13,
    timestamp: "2026-05-24T11:15:00Z",
    items: [
      {
        dishId: MeatDishId.GoredGored,
        weight: "0.50 Kilo",
        heat: "Spicy (በጣም የሚለበልብ)",
        extraInjera: true,
        extraKocho: false,
        customRequests: "Warm up the butter double times"
      }
    ],
    totalPrice: 750,
    status: "Ready to Serve (የደረሰ)",
    notes: "Takeaway order"
  }
];
