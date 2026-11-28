import type { ReactNode } from 'react';
import AppShellClient from '@/components/AppShellClient';

type AppShellProps = {
  title: string;
  subtitle?: string;
  back?: string;
  children: ReactNode;
  wide?: boolean;
};

export default function AppShell({ title, subtitle, back, children, wide }: AppShellProps) {
  return (
    <AppShellClient title={title} subtitle={subtitle} back={back} wide={wide}>
      {children}
    </AppShellClient>
  );
}