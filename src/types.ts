export enum PaymentStatus {
  PAID = 'PAGO',
  PENDING = 'PENDENTE',
  LATE = 'ATRASADO'
}

export interface Installment {
  date: string;
  amount: number;
}

export interface Trip {
  id: string;
  title: string;
  school: string;
  destination: string;
  date: string;
  departureTime: string;
  returnTime: string;
  totalPrice: number;
  asaasLink: string;
  classes: string[];
  itemsIncluded: string;
  foodInfo: string;
  activities: string;
  active: boolean;
  clauses: {
    payment: string;
    cancellation: string;
    pcd: string;
    general: string;
    docs: string;
  };
  installments: Installment[];
  year: number;
  createdAt: number;
}

export interface StudentRegistration {
  id: string;
  tripId: string;
  student: {
    name: string;
    cpf: string;
    rg: string;
    birthDate: string;
    class: string;
  };
  medical: {
    preExisting: string;
    preExistingDetails?: string;
    allergies: string;
    allergiesDetails?: string;
    foodRestrictions: string;
    foodRestrictionsDetails?: string;
    isPCD: string;
    isPCDDetails?: string;
    behaviors: string;
  };
  responsible: {
    name: string;
    cpf: string;
    rg: string;
    phone: string;
    email: string;
    address: string;
  };
  payer: {
    name: string;
    cpf: string;
  };
  signature: string; // base64
  financial: {
    status: PaymentStatus;
    paidAmount: number;
  };
  processedPaymentIds?: string[];
  createdAt: number;
}
