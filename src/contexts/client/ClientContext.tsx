import type { Client, CreateClientDTO } from "@/interfaces/ClientInterfaces";
import { createContext } from "react";

export interface ClientContextType {
  getClientById: (id: string) => Promise<Client | null>;
  createClient: (dto: CreateClientDTO) => Promise<Client>;
  updateClient: (id: string, dto: CreateClientDTO) => Promise<void>;
  deleteClientById: (id: string) => Promise<void>;
  searchClients: (q: string) => Promise<Client[]>;
  getTopClients: () => Promise<Client[]>;
  addClientBalance: (
    id: string,
    amount: number,
    description?: string,
  ) => Promise<Client | null>;
  removeClientBalance: (
    id: string,
    amount: number,
    description?: string,
  ) => Promise<Client | null>;
}

export const ClientContext = createContext<ClientContextType | null>(null);
