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
