import type {
  AppSettings,
  ContactMessage,
  Customer,
  DashboardStats,
  Expense,
  MaintenanceRecord,
  MonthlyRevenuePoint,
  Payment,
  Profile,
  RentalRequest,
  SaleInquiry,
  Vehicle,
  VehicleImage,
} from "@/types/domain";

type Table<Row, Insert, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type ProfileInsert = {
  id: string;
  role?: Profile["role"];
  full_name: string;
  phone?: string | null;
  email: string;
  access?: Profile["access"];
  created_at?: string;
};

export type VehicleInsert = {
  id?: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: Vehicle["transmission"];
  fuel: Vehicle["fuel"];
  seats: number;
  mileage: number;
  description?: string;
  rental_price_per_day?: number | null;
  sale_price?: number | null;
  availability?: Vehicle["availability"];
  offer_type: Vehicle["offer_type"];
  published?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type VehicleImageInsert = {
  id?: string;
  vehicle_id: string;
  storage_path: string;
  sort_order?: number;
  is_cover?: boolean;
  created_at?: string;
};

export type CustomerInsert = {
  id?: string;
  full_name: string;
  email: string;
  phone: string;
  created_at?: string;
};

export type RentalRequestInsert = {
  id?: string;
  vehicle_id: string;
  customer_id: string;
  start_date: string;
  end_date: string;
  status?: RentalRequest["status"];
  message?: string | null;
  contract_version?: string | null;
  contract_accepted_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type SaleInquiryInsert = {
  id?: string;
  vehicle_id: string;
  customer_id: string;
  status?: SaleInquiry["status"];
  message?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type PaymentInsert = {
  id?: string;
  kind: Payment["kind"];
  amount: number;
  status?: Payment["status"];
  rental_request_id?: string | null;
  sale_inquiry_id?: string | null;
  paid_at?: string | null;
  created_at?: string;
};

export type ExpenseInsert = {
  id?: string;
  category: Expense["category"];
  amount: number;
  label: string;
  spent_at: string;
  vehicle_id?: string | null;
  created_at?: string;
};

export type MaintenanceRecordInsert = {
  id?: string;
  vehicle_id: string;
  title: string;
  description?: string | null;
  cost?: number | null;
  performed_at: string;
  created_at?: string;
};

export type ContactMessageInsert = {
  id?: string;
  full_name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  created_at?: string;
};

export type AppSettingsInsert = {
  id?: string;
  company_name: string;
  phone?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  address?: string | null;
  about?: string | null;
  updated_at?: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, ProfileInsert>;
      vehicles: Table<Vehicle, VehicleInsert>;
      vehicle_images: Table<VehicleImage, VehicleImageInsert>;
      customers: Table<Customer, CustomerInsert>;
      rental_requests: Table<RentalRequest, RentalRequestInsert>;
      sale_inquiries: Table<SaleInquiry, SaleInquiryInsert>;
      payments: Table<Payment, PaymentInsert>;
      expenses: Table<Expense, ExpenseInsert>;
      maintenance_records: Table<MaintenanceRecord, MaintenanceRecordInsert>;
      app_settings: Table<AppSettings, AppSettingsInsert>;
      contact_messages: Table<ContactMessage, ContactMessageInsert>;
    };
    Views: {
      dashboard_stats: {
        Row: DashboardStats;
        Relationships: [];
      };
      monthly_revenue: {
        Row: MonthlyRevenuePoint;
        Relationships: [];
      };
    };
    Functions: {
      submit_contact_message: {
        Args: {
          p_full_name: string;
          p_email: string;
          p_phone: string | null;
          p_subject: string;
          p_message: string;
        };
        Returns: undefined;
      };
      set_vehicle_availability: {
        Args: {
          target: string;
          next_status: Vehicle["availability"];
        };
        Returns: undefined;
      };
      submit_vehicle_request: {
        Args: {
          p_vehicle_id: string;
          p_intent: string;
          p_full_name: string;
          p_email: string;
          p_phone: string;
          p_message: string;
          p_start_date: string | null;
          p_end_date: string | null;
          p_contract_accepted?: boolean;
          p_contract_version?: string | null;
        };
        Returns: string;
      };
    };
  };
};
