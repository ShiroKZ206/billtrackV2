export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  category: string;
  recurring: boolean;
  note: string;
  paid: boolean;
  createdAt: string;
  updatedAt: string;
}
