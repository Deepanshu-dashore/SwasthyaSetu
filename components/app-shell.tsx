"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Activity,
  Bot,
  BookOpen,
  CalendarClock,
  ChevronRight,
  Droplets,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Pill,
  QrCode,
  ShieldCheck,
  Siren,
  UserCircle,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

interface NavGroup {
  label: string
  items: NavItem[]
}

export function AppShell({
  children,
  pageTitle,
  pageSubtitle,
  actions,
}: {
  children: React.ReactNode
  pageTitle?: string
  pageSubtitle?: string
  actions?: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/")
    router.refresh()
  }

  const groups: NavGroup[] = [
    {
      label: t.nav.myHealth,
      items: [
        { title: t.nav.medicalRecords, href: "/records", icon: FileText },
        { title: t.nav.healthHistory, href: "/history", icon: History },
        {
          title: t.nav.healthPassport,
          href: "/passport",
          icon: QrCode,
          badge: "QR",
        },
      ],
    },
    {
      label: t.nav.aiAssistant,
      items: [
        { title: t.nav.reportExplainer, href: "/assistant/reports", icon: Bot },
        {
          title: t.nav.medicineInfo,
          href: "/assistant/medicines",
          icon: Pill,
        },
      ],
    },
    {
      label: t.nav.emergencyAssistance,
      items: [
        {
          title: t.nav.emergencySos,
          href: "/emergency/sos",
          icon: Siren,
          badge: "SOS",
        },
        {
          title: t.nav.bloodRequest,
          href: "/emergency/request",
          icon: Droplets,
        },
        {
          title: t.nav.myRequests,
          href: "/emergency/requests",
          icon: ListChecks,
        },
      ],
    },
    {
      label: t.nav.settings,
      items: [
        { title: t.nav.profile, href: "/settings/profile", icon: UserCircle },
        { title: t.nav.language, href: "/settings/language", icon: Globe },
        {
          title: t.nav.privacySecurity,
          href: "/settings/security",
          icon: ShieldCheck,
        },
      ],
    },
  ]

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard"
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="border-b border-sidebar-border px-3 py-2.5">
          <Link
            href="/dashboard"
            className="flex items-center justify-center rounded-lg group-data-[collapsible=icon]:justify-center dark:bg-white/95 dark:px-1.5 dark:py-1"
          >
            <Image
              src="/swasthyasetu-logo.png"
              alt={t.brandName}
              width={190}
              height={45}
              priority
              className="h-9 w-auto object-contain group-data-[collapsible=icon]:hidden"
            />
            <Image
              src="/swasthyasetu-icon.png"
              alt={t.brandName}
              width={32}
              height={32}
              priority
              className="hidden size-8 shrink-0 object-contain group-data-[collapsible=icon]:block"
            />
          </Link>
        </SidebarHeader>

        <SidebarContent className="px-1 py-2">
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href="/dashboard" />}
                  isActive={isActive("/dashboard")}
                  tooltip={t.nav.dashboard}
                  className={cn(
                    isActive("/dashboard") &&
                    "bg-[#1769AA] text-white hover:bg-[#1769AA]/90 hover:text-white"
                  )}
                >
                  <LayoutDashboard className="size-4" />
                  <span>{t.nav.dashboard}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>

          {groups.slice(0, 3).map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {group.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const active = isActive(item.href)
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          render={<Link href={item.href} />}
                          isActive={active}
                          tooltip={item.title}
                          className={cn(
                            active &&
                            "bg-[#1769AA] text-white hover:bg-[#1769AA]/90 hover:text-white"
                          )}
                        >
                          <item.icon className="size-4" />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                        {item.badge ? (
                          <SidebarMenuBadge
                            className={cn(
                              "text-[10px] font-semibold",
                              active
                                ? "bg-white/20 text-white"
                                : "bg-[#E7F6F5] text-[#0E6F6B]"
                            )}
                          >
                            {item.badge}
                          </SidebarMenuBadge>
                        ) : null}
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}

          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={<Link href="/appointments" />}
                    isActive={isActive("/appointments")}
                    tooltip={t.nav.appointments}
                    className={cn(
                      isActive("/appointments") &&
                      "bg-[#1769AA] text-white hover:bg-[#1769AA]/90 hover:text-white"
                    )}
                  >
                    <CalendarClock className="size-4" />
                    <span>{t.nav.appointments}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="bg-muted text-[10px] text-muted-foreground">
                    v2
                  </SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={<Link href="/project-overview" />}
                    isActive={isActive("/project-overview")}
                    tooltip={t.nav.projectOverview}
                    className={cn(
                      isActive("/project-overview") &&
                      "bg-[#1769AA] text-white hover:bg-[#1769AA]/90 hover:text-white"
                    )}
                  >
                    <BookOpen className="size-4" />
                    <span>{t.nav.projectOverview}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="bg-[#E7F6F5] text-[10px] font-semibold text-[#0E6F6B]">
                    Guide
                  </SidebarMenuBadge>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {groups[3].label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {groups[3].items.map((item) => {
                  const active = isActive(item.href)
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        render={<Link href={item.href} />}
                        isActive={active}
                        tooltip={item.title}
                        className={cn(
                          active &&
                          "bg-[#1769AA] text-white hover:bg-[#1769AA]/90 hover:text-white"
                        )}
                      >
                        <item.icon className="size-4" />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="space-y-2 border-t border-sidebar-border p-3 group-data-[collapsible=icon]:hidden">
          <div className="rounded-lg border border-border bg-[#F5F8FC] p-2.5 dark:bg-muted/50">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-full bg-[#1769AA]/10 text-xs font-semibold text-[#1769AA]">
                AS
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  Aarav Sharma
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {t.demoBadge}
                </p>
              </div>
              <Link
                href="/settings/profile"
                className="text-muted-foreground hover:text-foreground"
                aria-label="Profile settings"
              >
                <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="w-full justify-start gap-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-3.5" />
            <span>{language === "hi" ? "साइन आउट" : "Sign Out"}</span>
          </Button>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-background pb-20 md:pb-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-xs sm:px-4 md:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <div className="hidden h-5 w-px bg-border sm:block" />
            <div className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground md:text-base">
                {pageTitle || t.brandName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/passport"
              className="hidden items-center gap-1.5 rounded-lg border border-[#1769AA]/25 bg-[#1769AA]/5 px-2.5 py-1.5 text-xs font-medium text-[#1769AA] transition-colors hover:bg-[#1769AA]/10 sm:inline-flex"
            >
              <QrCode className="size-3.5" />
              <span>{t.nav.healthPassport}</span>
            </Link>

            <div
              className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
              role="group"
              aria-label="Language switch"
            >
              <Button
                type="button"
                size="xs"
                variant={language === "en" ? "default" : "ghost"}
                onClick={() => setLanguage("en")}
                className={cn(
                  "h-6 px-2 text-xs",
                  language === "en" && "bg-[#1769AA] text-white hover:bg-[#1769AA]"
                )}
              >
                EN
              </Button>
              <Button
                type="button"
                size="xs"
                variant={language === "hi" ? "default" : "ghost"}
                onClick={() => setLanguage("hi")}
                className={cn(
                  "h-6 px-2 text-xs",
                  language === "hi" && "bg-[#1769AA] text-white hover:bg-[#1769AA]"
                )}
              >
                हिं
              </Button>
            </div>

            <Link
              href="/emergency/request"
              className="hidden items-center gap-1.5 rounded-lg border border-[#D92D20]/30 bg-[#D92D20]/5 px-2.5 py-1.5 text-xs font-medium text-[#D92D20] transition-colors hover:bg-[#D92D20]/10 md:inline-flex"
            >
              <Droplets className="size-3.5" />
              <span>{t.common.requestBlood}</span>
            </Link>

            <Link
              href="/emergency/sos"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D92D20] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B42318]"
            >
              <Siren className="size-3.5" />
              <span>{t.common.sosButton}</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 space-y-5 p-3 sm:space-y-6 sm:p-4 md:p-6">
          {(pageSubtitle || actions) && (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              {pageSubtitle ? (
                <p className="text-sm text-muted-foreground">{pageSubtitle}</p>
              ) : (
                <div />
              )}
              {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
          )}
          {children}
        </main>

        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-card/95 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-xs md:hidden"
        >
          {[
            { href: "/dashboard", icon: LayoutDashboard, label: t.nav.dashboard },
            { href: "/records", icon: FileText, label: t.nav.medicalRecords },
            { href: "/passport", icon: QrCode, label: "QR" },
            { href: "/assistant/reports", icon: Activity, label: "AI" },
            { href: "/emergency/sos", icon: Siren, label: "SOS" },
          ].map((item) => {
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-11 min-w-12 flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-medium transition-colors",
                  active ? "text-[#1769AA]" : "text-muted-foreground"
                )}
              >
                <item.icon className="size-4" />
                <span className="max-w-[58px] truncate">{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </SidebarInset>
    </SidebarProvider>
  )
}
