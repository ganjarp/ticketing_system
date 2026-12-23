export type TicketPriority = "Low" | "Medium" | "High" | "Critical";

export type TicketStatus = "Open" | "In Progress" | "Resolved" | "Closed";

export type TicketDepartment =
  | "Front Office"
  | "Housekeeping"
  | "F&B"
  | "Engineering"
  | "Sales & Marketing"
  | "HRD"
  | "Accounting"
  | "Lainnya";

export type TicketCategory =
  | "Jaringan/WiFi"
  | "Komputer/PC"
  | "Printer"
  | "Telepon/PABX"
  | "Software/VHP"
  | "CCTV"
  | "Lainnya";

export interface Ticket {
  id: string;
  ticket_code: string;
  reporter_name: string;
  department: string;
  location: string;
  category: string;
  priority: TicketPriority;
  title: string;
  description: string;
  status: TicketStatus;
  assigned_to: string | null;
  it_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketInsert {
  reporter_name: string;
  department: TicketDepartment;
  location: string;
  category: TicketCategory;
  priority: TicketPriority;
  title: string;
  description: string;
}

export interface TicketUpdate {
  status: TicketStatus;
  assigned_to: string | null;
  it_notes: string | null;
}
