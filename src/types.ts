export enum MeatDishId {
  Tire = "Tire",
  TibisInat = "TibisInat",
  TibisKey = "TibisKey",
  Slash = "Slash",
  GoredGored = "GoredGored",
  Shekla = "Shekla"
}

export enum PortionWeight {
  Quarter = "0.25 Kilo",
  Half = "0.50 Kilo",
  ThreeQuarters = "0.75 Kilo",
  Full = "1.00 Kilo"
}

export enum HeatLevel {
  Mild = "Mild (ቀላል)",
  Medium = "Medium (መካከለኛ)",
  Spicy = "Spicy (በጣም የሚለበልብ)"
}

export enum OrderStatus {
  Preparing = "Preparing (በመዘጋጀት ላይ)",
  Ready = "Ready to Serve (የደረሰ)",
  Completed = "Paid & Completed (የተጠናቀቀ)"
}

export interface DishDetails {
  id: string;
  nameAm: string;
  nameEn: string;
  pricePerKilo: number;
  description?: string;
  culturalNote?: string;
  category: "Raw" | "Grilled" | "StirFried";
  iconName: string;
}

export interface SelectedItemCustomization {
  dishId: string;
  weight: PortionWeight;
  heat: HeatLevel;
  extraInjera: boolean;
  extraKocho: boolean;
  customRequests: string;
}

export interface CustomerOrder {
  orderId: number;
  orderNumber: number;
  timestamp: string;
  items: SelectedItemCustomization[];
  totalPrice: number;
  status: OrderStatus;
  notes?: string;
}
