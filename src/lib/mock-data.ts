export type Cliente = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  veiculos: number;
  desde: string;
};

export type Veiculo = {
  id: string;
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  cliente: string;
  km: number;
  status: "Em serviço" | "Aguardando peça" | "Pronto" | "Entregue";
};

export const clientes: Cliente[] = [
  { id: "1", nome: "Marcos Andrade", telefone: "(71) 98812-4455", email: "marcos.andrade@email.com", cidade: "Salvador", veiculos: 2, desde: "03/2023" },
  { id: "2", nome: "Juliana Ferreira", telefone: "(71) 99134-7781", email: "ju.ferreira@email.com", cidade: "Lauro de Freitas", veiculos: 1, desde: "08/2023" },
  { id: "3", nome: "Transportes Vale Norte", telefone: "(71) 3345-1180", email: "contato@valenorte.com.br", cidade: "Simões Filho", veiculos: 7, desde: "01/2022" },
  { id: "4", nome: "Rafael Souza", telefone: "(71) 98220-9012", email: "rafael.souza@email.com", cidade: "Camaçari", veiculos: 1, desde: "05/2024" },
  { id: "5", nome: "Patrícia Lima", telefone: "(71) 99677-3320", email: "patricia.lima@email.com", cidade: "Salvador", veiculos: 3, desde: "11/2021" },
  { id: "6", nome: "Auto Peças Barra", telefone: "(71) 3021-4477", email: "financeiro@apbarra.com.br", cidade: "Salvador", veiculos: 4, desde: "06/2020" },
];

export const veiculos: Veiculo[] = [
  { id: "1", placa: "JQP-2A18", modelo: "Onix 1.0 Turbo", marca: "Chevrolet", ano: 2021, cliente: "Marcos Andrade", km: 68420, status: "Em serviço" },
  { id: "2", placa: "PLM-7C90", modelo: "HB20 Comfort", marca: "Hyundai", ano: 2019, cliente: "Juliana Ferreira", km: 91230, status: "Aguardando peça" },
  { id: "3", placa: "BRA-1D22", modelo: "Sprinter 415", marca: "Mercedes-Benz", ano: 2020, cliente: "Transportes Vale Norte", km: 214800, status: "Em serviço" },
  { id: "4", placa: "OZK-5T31", modelo: "Strada Freedom", marca: "Fiat", ano: 2022, cliente: "Rafael Souza", km: 41500, status: "Pronto" },
  { id: "5", placa: "GHT-9K04", modelo: "Corolla XEi", marca: "Toyota", ano: 2018, cliente: "Patrícia Lima", km: 132700, status: "Entregue" },
  { id: "6", placa: "SDA-3F77", modelo: "Saveiro Robust", marca: "Volkswagen", ano: 2023, cliente: "Auto Peças Barra", km: 28900, status: "Em serviço" },
];

export const faturamentoSemana = [
  { dia: "Seg", valor: 1840 },
  { dia: "Ter", valor: 2260 },
  { dia: "Qua", valor: 1420 },
  { dia: "Qui", valor: 3180 },
  { dia: "Sex", valor: 4120 },
  { dia: "Sáb", valor: 2650 },
];

export const servicosDoDia = [
  { id: "OS-1042", veiculo: "Onix 1.0 Turbo · JQP-2A18", servico: "Revisão do alternador", mecanico: "Cleber", status: "Em serviço" as const },
  { id: "OS-1043", veiculo: "Sprinter 415 · BRA-1D22", servico: "Troca de bateria e cabos", mecanico: "Ivan", status: "Em serviço" as const },
  { id: "OS-1044", veiculo: "HB20 Comfort · PLM-7C90", servico: "Motor de partida", mecanico: "Cleber", status: "Aguardando peça" as const },
  { id: "OS-1045", veiculo: "Strada Freedom · OZK-5T31", servico: "Instalação de som", mecanico: "Diego", status: "Pronto" as const },
];

export type ServicoAgosto = {
  id: string;
  data: string;
  descricao: string;
  tipo: "Serviço" | "Scanner" | "Peça";
  valor: number;
  pago: boolean;
};

export const servicosAgosto: ServicoAgosto[] = [
  { id: "1", data: "31/07", descricao: "Onix - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "2", data: "31/07", descricao: "Scanner", tipo: "Scanner", valor: 70, pago: true },
  { id: "3", data: "03/08", descricao: "Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "4", data: "03/08", descricao: "Cobalt - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "5", data: "03/08", descricao: "Cobalt - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "6", data: "04/08", descricao: "Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "7", data: "04/08", descricao: "Strada - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "8", data: "06/08", descricao: "Courier - Serviço", tipo: "Serviço", valor: 120, pago: true },
  { id: "9", data: "06/08", descricao: "Courier - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "10", data: "07/08", descricao: "HB20 - Serviço", tipo: "Serviço", valor: 400, pago: true },
  { id: "11", data: "07/08", descricao: "HB20 - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "12", data: "07/08", descricao: "Gol - Serviço", tipo: "Serviço", valor: 70, pago: true },
  { id: "13", data: "10/08", descricao: "Palio", tipo: "Serviço", valor: 80, pago: true },
  { id: "14", data: "10/08", descricao: "Doblo - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "15", data: "10/08", descricao: "Doblo - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "16", data: "10/08", descricao: "Corsa - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "17", data: "10/08", descricao: "Fox - Arranque", tipo: "Peça", valor: 130, pago: true },
  { id: "18", data: "11/08", descricao: "I30 - Serviço", tipo: "Serviço", valor: 200, pago: true },
  { id: "19", data: "12/08", descricao: "Honda - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "20", data: "13/08", descricao: "Onix - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "21", data: "14/08", descricao: "Palio - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "22", data: "14/08", descricao: "Palio - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "23", data: "14/08", descricao: "HB20 - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "24", data: "14/08", descricao: "HB20 - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "25", data: "15/08", descricao: "Serviço (Sábado)", tipo: "Serviço", valor: 40, pago: false },
  { id: "26", data: "17/08", descricao: "Cerato - Serviço", tipo: "Serviço", valor: 180, pago: false },
  { id: "27", data: "17/08", descricao: "Cerato - Scanner", tipo: "Scanner", valor: 60, pago: false },
  { id: "28", data: "17/08", descricao: "Etios - Serviço", tipo: "Serviço", valor: 120, pago: true },
  { id: "29", data: "17/08", descricao: "Farol de Milha", tipo: "Peça", valor: 30, pago: false },
];

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
