import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Logo } from "@/components/logo";
import { useAcesso } from "@/hooks/use-acesso";
import { SEGMENTOS } from "@/lib/onboarding.server";
import { rotuloEquipe } from "@/lib/equipe";
import { configSegmento } from "@/lib/segmento-item";
import { RecursoBloqueadoDialog } from "@/components/recurso-gate";

import {
  LayoutDashboard,
  Users,
  Car,
  Wrench,
  Package,
  Receipt,
  CalendarDays,
  BarChart3,
  HardHat,
  
  Settings,
  Building2,
  CreditCard,
  ListChecks,
  Lock,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

type ItemMenu = {
  title: string;
  url: string;
  icon: typeof Users;
  feature?: string;
};

const operacao: ItemMenu[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Clientes", url: "/clientes", icon: Users },
  { title: "Veículos", url: "/veiculos", icon: Car },
  { title: "Ordens de serviço", url: "/ordens", icon: Wrench },
  { title: "Agenda", url: "/agenda", icon: CalendarDays, feature: "agenda" },
  
];

const gestaoBase: ItemMenu[] = [
  { title: "Catálogo de serviços", url: "/servicos", icon: ListChecks },
  { title: "Orçamentos", url: "/orcamentos", icon: Receipt },
  { title: "Estoque", url: "/estoque", icon: Package, feature: "estoque" },
  { title: "Equipe", url: "/mecanicos", icon: HardHat, feature: "equipe" },
  { title: "Relatórios", url: "/relatorios", icon: BarChart3, feature: "financeiro_avancado" },
  { title: "Meu plano", url: "/plano", icon: CreditCard },
  { title: "Configurações", url: "/configuracoes", icon: Settings },
];

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const fecharNoMobile = () => {
    if (isMobile) setOpenMobile(false);
  };
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const { isSuperAdmin, contexto, temRecurso } = useAcesso();
  const [bloqueado, setBloqueado] = useState<string | null>(null);
  const nomeOficina = contexto?.organizacao_nome ?? "Meu negócio";
  const segmento = (contexto as any)?.organizacao_segmento as string | null | undefined;
  const rotulo = SEGMENTOS.find((s) => s.value === segmento)?.label ?? segmento ?? "Gestão de serviços";

  const cfgItem = configSegmento(segmento);

  const gestao = gestaoBase.map((item) =>
    item.url === "/mecanicos"
      ? { ...item, title: rotuloEquipe(segmento).menu }
      : item,
  );

  const operacaoMenu = operacao.map((item) =>
    item.url === "/veiculos" ? { ...item, title: cfgItem.rotuloPlural } : item,
  );

  const renderItems = (items: ItemMenu[]) => (
    <SidebarMenu>
      {items.map((item) => {
        const travado = Boolean(item.feature) && !temRecurso(item.feature!);
        return (
          <SidebarMenuItem key={item.url}>
            {travado ? (
              <SidebarMenuButton
                tooltip={`${item.title} (plano superior)`}
                onClick={() => {
                  fecharNoMobile();
                  setBloqueado(item.feature!);
                }}
                className="text-sidebar-foreground/80"
              >
                <item.icon className="h-4 w-4" />
                {!collapsed && (
                  <span className="flex flex-1 items-center justify-between gap-2">
                    <span>{item.title}</span>
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                  </span>
                )}
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton asChild isActive={pathname === item.url} tooltip={item.title}>
                <Link to={item.url} className="flex items-center gap-3" onClick={fecharNoMobile}>
                  <item.icon className="h-4 w-4" />
                  {!collapsed && <span>{item.title}</span>}
                </Link>
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sidebar-accent shadow-sm">
            <Logo variante="simbolo" className="h-7 w-7 brightness-110 contrast-125" />
          </span>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-bold tracking-tight">{nomeOficina}</p>
              <p className="truncate text-xs text-sidebar-foreground/70">{rotulo}</p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Operação</SidebarGroupLabel>
          <SidebarGroupContent>{renderItems(operacaoMenu)}</SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Gestão</SidebarGroupLabel>
          <SidebarGroupContent>{renderItems(gestao)}</SidebarGroupContent>
        </SidebarGroup>
        {isSuperAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Administração</SidebarGroupLabel>
            <SidebarGroupContent>
              {renderItems([
                { title: "Controle de Assinantes", url: "/assinantes", icon: Building2 },
              ])}
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <RecursoBloqueadoDialog
        feature={bloqueado}
        open={bloqueado !== null}
        onOpenChange={(v) => !v && setBloqueado(null)}
      />
    </Sidebar>
  );
}
