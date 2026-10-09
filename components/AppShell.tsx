"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, SignUpButton, SignOutButton, SignedIn, SignedOut, UserButton, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/Button";
import { TAGLINE } from "@/lib/brand";
import { Logo } from "@/components/Logo";
import { CheckCircle, PenTool, MessageSquare, UserPlus, BarChart3, LucideIcon } from "lucide-react";

import { navLinks } from "@/lib/nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoaded, user } = useUser();

  return (
    <div className="flex flex-col lg:flex-row min-h-screen">
      {/* Skip to content */}
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-primary text-white p-4 z-[100] rounded-lg">
        Skip to content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 fixed inset-y-0 left-0 bg-sidebar border-r border-border z-40">
        <div className="p-6">
          <Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg block">
            <Logo size={32} />
          </Link>
          <p className="text-xs text-muted mt-2 font-medium">{TAGLINE}</p>
        </div>
        
        <nav aria-label="Main" className="flex-1 px-4 space-y-1 overflow-y-auto">
          <NavLink href="/" label="Check" icon={CheckCircle} pathname={pathname} />
          
          <div className="pt-4 pb-1">
            <span className="px-3 text-xs font-semibold text-muted uppercase tracking-wider">Practice</span>
          </div>
          <NavLink href="/practice/rewrite" label="Rewrite" icon={PenTool} pathname={pathname} sub />
          <NavLink href="/practice/reply" label="Smart Reply" icon={MessageSquare} pathname={pathname} sub />
          <NavLink href="/practice/roleplay" label="Role-play" icon={UserPlus} pathname={pathname} sub />
          
          <div className="pt-4 pb-1">
            <span className="px-3 text-xs font-semibold text-muted uppercase tracking-wider">Progress</span>
          </div>
          <NavLink href="/dashboard" label="Dashboard" icon={BarChart3} pathname={pathname} />
        </nav>

        <div className="p-4 border-t border-border mt-auto">
          <AuthControls isLoaded={isLoaded} user={user} mobile={false} />
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden h-[56px] fixed top-0 inset-x-0 bg-surface border-b border-border z-40 flex items-center justify-between px-4">
        <Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg">
          <Logo size={24} showText />
        </Link>
        <div className="flex items-center gap-2">
          <AuthControls isLoaded={isLoaded} user={user} mobile={true} />
        </div>
      </header>

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 lg:pl-64 pt-[56px] lg:pt-0 pb-[env(safe-area-inset-bottom)] mb-[60px] lg:mb-0 w-full">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav aria-label="Mobile Navigation" className="lg:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-border z-40 flex justify-between px-1 pb-[env(safe-area-inset-bottom)]">
        {navLinks.map((link) => {
          const isActive = pathname === link.href || (pathname === "/pos" && link.href === "/practice/rewrite");
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex-1 flex flex-col items-center justify-center py-2 min-h-[56px] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg transition-colors ${
                isActive ? "text-primary" : "text-muted hover:text-foreground"
              }`}
            >
              <Icon size={20} className="mb-1" />
              <span className="text-[10px] font-medium leading-none">{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function NavLink({ href, label, icon: Icon, pathname, sub = false }: { href: string; label: string; icon: LucideIcon; pathname: string; sub?: boolean }) {
  const isActive = pathname === href || (pathname === "/pos" && href === "/practice/rewrite");
  
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        sub ? "ml-4" : ""
      } ${
        isActive 
          ? "bg-primary-soft text-primary font-medium" 
          : "text-muted hover:text-foreground hover:bg-surface/50"
      }`}
    >
      <Icon size={18} />
      <span>{label}</span>
    </Link>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function AuthControls({ isLoaded, user, mobile }: { isLoaded: boolean; user: any; mobile: boolean }) {
  if (!isLoaded) {
    return <div className="h-10 w-full bg-border animate-pulse rounded-xl"></div>;
  }
  
  return (
    <>
      <SignedOut>
        {mobile ? (
          <div className="flex items-center gap-2">
             <SignInButton mode="modal">
               <Button variant="ghost" className="px-3 py-1.5 text-sm min-h-[44px]" aria-label="Sign in">Sign in</Button>
             </SignInButton>
          </div>
        ) : (
          <div className="flex flex-col gap-2 w-full">
            <SignInButton mode="modal">
              <Button variant="secondary" className="w-full justify-center" aria-label="Sign in">Sign in</Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button variant="primary" className="w-full justify-center" aria-label="Sign up">Sign up</Button>
            </SignUpButton>
          </div>
        )}
      </SignedOut>
      <SignedIn>
        <div className={`flex items-center gap-3 w-full ${mobile ? "justify-end" : ""}`}>
          <UserButton appearance={{ elements: { avatarBox: "w-8 h-8 rounded-full" } }} />
          {!mobile && (
            <div className="flex flex-col overflow-hidden flex-1">
              <span className="text-sm font-semibold text-foreground truncate">
                {user?.firstName || user?.emailAddresses[0]?.emailAddress?.split("@")[0] || ""}
              </span>
              <SignOutButton redirectUrl="/">
                <button className="text-xs text-muted hover:text-foreground text-left focus:outline-none focus-visible:underline">
                  Sign out
                </button>
              </SignOutButton>
            </div>
          )}
        </div>
      </SignedIn>
    </>
  );
}
